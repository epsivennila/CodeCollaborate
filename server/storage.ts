import { 
  type User, type InsertUser, 
  type Session, type InsertSession,
  type Participant, type InsertParticipant,
  type Problem, type InsertProblem,
  type CodeExecution, type InsertCodeExecution
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Session operations
  createSession(session: InsertSession): Promise<Session>;
  getSession(id: string): Promise<Session | undefined>;
  getSessionByShortUrl(shortUrl: string): Promise<Session | undefined>;
  updateSessionStatus(id: string, isActive: number): Promise<void>;

  // Participant operations
  addParticipant(participant: InsertParticipant): Promise<Participant>;
  getSessionParticipants(sessionId: string): Promise<Participant[]>;
  updateParticipantCode(id: string, code: string): Promise<void>;
  updateParticipantStatus(id: string, status: string): Promise<void>;
  getParticipant(id: string): Promise<Participant | undefined>;
  removeParticipant(id: string): Promise<void>;
  getActiveSessionsByAdmin(adminId: string): Promise<Session[]>;
  getAllSessions(): Promise<Session[]>;
  getActiveParticipantsByUsername(username: string): Promise<Participant[]>;
  removeParticipantByUsernameAndDevice(username: string, deviceId: string): Promise<void>;

  // Problem operations
  createProblem(problem: InsertProblem): Promise<Problem>;
  getAllProblems(): Promise<Problem[]>;
  getProblem(id: string): Promise<Problem | undefined>;
  updateProblem(id: string, problem: Partial<Problem>): Promise<void>;
  deleteProblem(id: string): Promise<void>;

  // Code execution operations
  saveCodeExecution(execution: InsertCodeExecution): Promise<CodeExecution>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private sessions: Map<string, Session> = new Map();
  private participants: Map<string, Participant> = new Map();
  private problems: Map<string, Problem> = new Map();
  private codeExecutions: Map<string, CodeExecution> = new Map();

  constructor() {
    // Add default admin user
    const adminId = randomUUID();
    this.users.set(adminId, {
      id: adminId,
      username: "admin",
      password: "admin123",
      role: "admin"
    });

    // Add sample problems
    this.seedProblems();
  }

  private seedProblems() {
    const problems = [
      {
        title: "Two Sum Problem",
        description: "Find two numbers that add up to target",
        instructions: "Given an array of integers and a target sum, return the indices of two numbers that add up to the target.",
        sampleInput: "nums = [2,7,11,15], target = 9",
        sampleOutput: "[0,1]",
        difficulty: "Easy",
        category: "Arrays",
        constraints: { length: "2 ≤ nums.length ≤ 10^4", range: "-10^9 ≤ nums[i] ≤ 10^9" }
      },
      {
        title: "Binary Search Tree",
        description: "Implement BST operations",
        instructions: "Implement a binary search tree with insert, search, and delete operations.",
        sampleInput: "insert(5), insert(3), insert(7), search(3)",
        sampleOutput: "true",
        difficulty: "Medium",
        category: "Data Structures",
        constraints: { nodes: "1 ≤ n ≤ 1000", values: "1 ≤ val ≤ 1000" }
      },
      {
        title: "Graph Traversal",
        description: "DFS and BFS implementation",
        instructions: "Implement depth-first search and breadth-first search algorithms for graph traversal.",
        sampleInput: "graph = [[1,2],[0,2],[0,1]], start = 0",
        sampleOutput: "[0,1,2]",
        difficulty: "Hard",
        category: "Algorithms",
        constraints: { vertices: "1 ≤ V ≤ 100", edges: "0 ≤ E ≤ V*(V-1)/2" }
      }
    ];

    problems.forEach(problem => {
      const id = randomUUID();
      this.problems.set(id, {
        id,
        ...problem,
        createdAt: new Date()
      });
    });
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      id,
      username: insertUser.username,
      password: insertUser.password,
      role: insertUser.role || "student"
    };
    this.users.set(id, user);
    return user;
  }

  // Session operations
  async createSession(insertSession: InsertSession): Promise<Session> {
    const id = randomUUID();
    const shortUrl = Math.random().toString(36).substring(2, 8);
    const session: Session = {
      id,
      shortUrl,
      adminId: insertSession.adminId,
      isActive: 1,
      createdAt: new Date()
    };
    this.sessions.set(id, session);
    return session;
  }

  async getSession(id: string): Promise<Session | undefined> {
    return this.sessions.get(id);
  }

  async getSessionByShortUrl(shortUrl: string): Promise<Session | undefined> {
    return Array.from(this.sessions.values()).find(session => session.shortUrl === shortUrl);
  }

  async updateSessionStatus(id: string, isActive: number): Promise<void> {
    const session = this.sessions.get(id);
    if (session) {
      session.isActive = isActive;
      this.sessions.set(id, session);
    }
  }

  // Participant operations
  async addParticipant(insertParticipant: InsertParticipant): Promise<Participant> {
    const id = randomUUID();
    const participant: Participant = {
      id,
      ...insertParticipant,
      code: "",
      language: "python",
      status: "idle",
      joinedAt: new Date()
    };
    this.participants.set(id, participant);
    return participant;
  }

  async getSessionParticipants(sessionId: string): Promise<Participant[]> {
    return Array.from(this.participants.values()).filter(p => p.sessionId === sessionId);
  }

  async updateParticipantCode(id: string, code: string): Promise<void> {
    const participant = this.participants.get(id);
    if (participant) {
      participant.code = code;
      this.participants.set(id, participant);
    }
  }

  async updateParticipantStatus(id: string, status: string): Promise<void> {
    const participant = this.participants.get(id);
    if (participant) {
      participant.status = status;
      this.participants.set(id, participant);
    }
  }

  async getParticipant(id: string): Promise<Participant | undefined> {
    return this.participants.get(id);
  }

  async removeParticipant(id: string): Promise<void> {
    this.participants.delete(id);
  }

  async getActiveSessionsByAdmin(adminId: string): Promise<Session[]> {
    return Array.from(this.sessions.values()).filter(session => 
      session.adminId === adminId && session.isActive === 1
    );
  }

  async getAllSessions(): Promise<Session[]> {
    return Array.from(this.sessions.values());
  }

  async getActiveParticipantsByUsername(username: string): Promise<Participant[]> {
    const activeParticipants: Participant[] = [];
    
    for (const participant of Array.from(this.participants.values())) {
      if (participant.username === username) {
        const session = await this.getSession(participant.sessionId);
        if (session && session.isActive === 1) {
          activeParticipants.push(participant);
        }
      }
    }
    
    return activeParticipants;
  }

  async removeParticipantByUsernameAndDevice(username: string, deviceId: string): Promise<void> {
    const participantToRemove = Array.from(this.participants.values()).find(
      p => p.username === username && p.deviceId === deviceId
    );
    
    if (participantToRemove) {
      this.participants.delete(participantToRemove.id);
    }
  }

  // Problem operations
  async createProblem(insertProblem: InsertProblem): Promise<Problem> {
    const id = randomUUID();
    const problem: Problem = {
      id,
      title: insertProblem.title,
      description: insertProblem.description,
      instructions: insertProblem.instructions,
      sampleInput: insertProblem.sampleInput || null,
      sampleOutput: insertProblem.sampleOutput || null,
      difficulty: insertProblem.difficulty,
      category: insertProblem.category,
      constraints: insertProblem.constraints || null,
      createdAt: new Date()
    };
    this.problems.set(id, problem);
    return problem;
  }

  async getAllProblems(): Promise<Problem[]> {
    return Array.from(this.problems.values());
  }

  async getProblem(id: string): Promise<Problem | undefined> {
    return this.problems.get(id);
  }

  async updateProblem(id: string, updates: Partial<Problem>): Promise<void> {
    const problem = this.problems.get(id);
    if (problem) {
      Object.assign(problem, updates);
      this.problems.set(id, problem);
    }
  }

  async deleteProblem(id: string): Promise<void> {
    this.problems.delete(id);
  }

  // Code execution operations
  async saveCodeExecution(insertExecution: InsertCodeExecution): Promise<CodeExecution> {
    const id = randomUUID();
    const execution: CodeExecution = {
      id,
      ...insertExecution,
      output: null,
      error: null,
      executionTime: null,
      createdAt: new Date()
    };
    this.codeExecutions.set(id, execution);
    return execution;
  }
}

export const storage = new MemStorage();
