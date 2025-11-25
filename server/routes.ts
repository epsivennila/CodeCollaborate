import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { spawn } from "child_process";
import { storage } from "./storage";
import { insertSessionSchema, insertParticipantSchema, insertProblemSchema } from "@shared/schema";
import { z } from "zod";

interface WSMessage {
  type: string;
  payload: any;
}

interface SessionConnection {
  sessionId: string;
  participantId?: string;
  role: 'admin' | 'student';
  ws: WebSocket;
}

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // WebSocket server for real-time collaboration
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  const connections = new Map<WebSocket, SessionConnection>();

  function broadcastToSession(sessionId: string, message: WSMessage, targetRole?: string) {
    connections.forEach((connection, ws) => {
      if (connection.sessionId === sessionId && 
          ws.readyState === WebSocket.OPEN &&
          (!targetRole || connection.role === targetRole)) {
        ws.send(JSON.stringify(message));
      }
    });
  }

  // Auth routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      const user = await storage.getUserByUsername(username);
      
      if (!user || user.password !== password) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      res.json({ user: { id: user.id, username: user.username, role: user.role } });
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Session routes
  app.post("/api/sessions", async (req, res) => {
    try {
      const sessionData = insertSessionSchema.parse(req.body);
      const session = await storage.createSession(sessionData);
      
      res.json(session);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid session data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create session" });
    }
  });

  app.get("/api/sessions/:identifier", async (req, res) => {
    try {
      const { identifier } = req.params;
      
      // Try to get session by ID first, then by shortUrl
      let session = await storage.getSession(identifier);
      if (!session) {
        session = await storage.getSessionByShortUrl(identifier);
      }
      
      if (!session || !session.isActive) {
        return res.status(404).json({ message: "Session not found or inactive" });
      }

      res.json(session);
    } catch (error) {
      res.status(500).json({ message: "Failed to get session" });
    }
  });

  app.get("/api/sessions/:sessionId/participants", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const participants = await storage.getSessionParticipants(sessionId);
      res.json(participants);
    } catch (error) {
      res.status(500).json({ message: "Failed to get participants" });
    }
  });

  // Check for existing active sessions
  app.post("/api/sessions/check-existing", async (req, res) => {
    try {
      const { username, deviceId } = req.body;
      
      if (!username || !deviceId) {
        return res.status(400).json({ message: "Username and deviceId are required" });
      }

      const activeParticipants = await storage.getActiveParticipantsByUsername(username);
      
      // Check if user has ANY active session (regardless of device)
      const existingSession = activeParticipants[0];
      
      if (existingSession) {
        const session = await storage.getSession(existingSession.sessionId);
        return res.json({ 
          hasExistingSession: true, 
          participant: existingSession,
          session 
        });
      }

      res.json({ hasExistingSession: false });
    } catch (error) {
      res.status(500).json({ message: "Failed to check existing sessions" });
    }
  });

  // Force close existing session
  app.post("/api/sessions/force-close", async (req, res) => {
    try {
      const { username, existingParticipantId } = req.body;
      
      if (!username || !existingParticipantId) {
        return res.status(400).json({ message: "Username and existingParticipantId are required" });
      }

      const existingParticipant = await storage.getParticipant(existingParticipantId);
      
      if (existingParticipant && existingParticipant.username === username) {
        await storage.removeParticipant(existingParticipantId);
        
        // Broadcast forced disconnection
        broadcastToSession(existingParticipant.sessionId, {
          type: 'force_disconnect',
          payload: { 
            participantId: existingParticipant.id,
            username,
            message: 'You have been disconnected because you joined from another device/browser'
          }
        });
      }

      res.json({ message: "Session closed successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to force close session" });
    }
  });

  app.post("/api/sessions/:sessionId/join", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const participantData = insertParticipantSchema.parse({
        sessionId,
        username: req.body.username,
        deviceId: req.body.deviceId
      });
      
      const participant = await storage.addParticipant(participantData);
      res.json(participant);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid participant data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to join session" });
    }
  });

  // End session
  app.post("/api/sessions/:sessionId/end", async (req, res) => {
    try {
      const { sessionId } = req.params;
      await storage.updateSessionStatus(sessionId, 0);
      
      // Broadcast session ended to all participants
      broadcastToSession(sessionId, {
        type: 'session_ended',
        payload: { message: 'Session has been ended by the admin' }
      });
      
      res.json({ message: "Session ended successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to end session" });
    }
  });

  // Remove participant (kick)
  app.delete("/api/sessions/:sessionId/participants/:participantId", async (req, res) => {
    try {
      const { sessionId, participantId } = req.params;
      await storage.removeParticipant(participantId);
      
      // Broadcast participant removal to session
      broadcastToSession(sessionId, {
        type: 'participant_removed',
        payload: { participantId }
      });
      
      res.json({ message: "Participant removed successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to remove participant" });
    }
  });

  // Get admin's active sessions
  app.get("/api/admin/:adminId/sessions/active", async (req, res) => {
    try {
      const { adminId } = req.params;
      const activeSessions = await storage.getActiveSessionsByAdmin(adminId);
      res.json(activeSessions);
    } catch (error) {
      res.status(500).json({ message: "Failed to get active sessions" });
    }
  });

  // Code execution route
  app.post("/api/execute", async (req, res) => {
    try {
      const { code, language } = req.body;
      const startTime = Date.now();
      
      let output = "";
      let error = null;

      if (language === "python") {
        try {
          // Create a promise to handle the Python execution
          const executionResult = await new Promise<{output: string, error: string}>((resolve) => {
            const python = spawn('python', ['-c', code], {
              timeout: 10000, // 10 second timeout
              stdio: ['pipe', 'pipe', 'pipe']
            });

            let stdout = '';
            let stderr = '';

            python.stdout.on('data', (data) => {
              stdout += data.toString();
            });

            python.stderr.on('data', (data) => {
              stderr += data.toString();
            });

            python.on('close', (code) => {
              resolve({
                output: stdout.trim(),
                error: stderr.trim() || (code !== 0 ? `Process exited with code ${code}` : '')
              });
            });

            python.on('error', (err) => {
              resolve({
                output: '',
                error: `Execution error: ${err.message}`
              });
            });
          });

          output = executionResult.output;
          error = executionResult.error || null;
        } catch (e) {
          error = `Python execution failed: ${(e as Error).message}`;
        }
      } else if (language === "javascript") {
        try {
          // For JavaScript, we can use a safer evaluation approach
          const originalConsole = console.log;
          const logs: string[] = [];
          
          // Capture console.log output
          console.log = (...args) => {
            logs.push(args.map(arg => String(arg)).join(' '));
          };

          // Execute the code in a try-catch
          eval(code);
          
          // Restore console.log
          console.log = originalConsole;
          
          output = logs.join('\n');
        } catch (e) {
          error = (e as Error).message;
        }
      } else {
        output = `Language "${language}" is not supported yet. Supported languages: Python, JavaScript`;
      }

      const executionTime = Date.now() - startTime;
      res.json({ output, error, executionTime });
    } catch (error) {
      res.status(500).json({ message: "Code execution failed", error: (error as Error).message });
    }
  });

  // Problem routes
  app.get("/api/problems", async (req, res) => {
    try {
      const problems = await storage.getAllProblems();
      res.json(problems);
    } catch (error) {
      res.status(500).json({ message: "Failed to get problems" });
    }
  });

  app.post("/api/problems", async (req, res) => {
    try {
      const problemData = insertProblemSchema.parse(req.body);
      const problem = await storage.createProblem(problemData);
      res.json(problem);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid problem data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create problem" });
    }
  });

  app.put("/api/problems/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      await storage.updateProblem(id, updates);
      res.json({ message: "Problem updated successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to update problem" });
    }
  });

  app.delete("/api/problems/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteProblem(id);
      res.json({ message: "Problem deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete problem" });
    }
  });

  // WebSocket handling
  wss.on('connection', (ws, request) => {
    ws.on('message', async (data) => {
      try {
        const message: WSMessage = JSON.parse(data.toString());
        const connection = connections.get(ws);

        switch (message.type) {
          case 'join_session':
            const { sessionId, participantId, role } = message.payload;
            connections.set(ws, { sessionId, participantId, role, ws });
            
            // Broadcast to admin about new participant
            if (role === 'student') {
              broadcastToSession(sessionId, {
                type: 'participant_joined',
                payload: { participantId }
              }, 'admin');
            }
            break;

          case 'code_update':
            if (connection) {
              const { code } = message.payload;
              if (connection.participantId) {
                await storage.updateParticipantCode(connection.participantId, code);
                await storage.updateParticipantStatus(connection.participantId, 'writing');
                
                // Broadcast code update to admin
                broadcastToSession(connection.sessionId, {
                  type: 'participant_code_updated',
                  payload: { participantId: connection.participantId, code }
                }, 'admin');
              }
            }
            break;

          case 'status_update':
            if (connection?.participantId) {
              const { status } = message.payload;
              await storage.updateParticipantStatus(connection.participantId, status);
              
              broadcastToSession(connection.sessionId, {
                type: 'participant_status_updated',
                payload: { participantId: connection.participantId, status }
              }, 'admin');
            }
            break;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      connections.delete(ws);
    });
  });

  return httpServer;
}
