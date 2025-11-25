import { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Play, Circle, AlertTriangle } from "lucide-react";
import CodeEditor from "../components/code-editor";
import CodeOutput from "../components/code-output";
import { useWebSocket } from "../hooks/use-websocket";
import { apiRequest } from "../lib/queryClient";
import { useToast } from "../hooks/use-toast";
import { getOrCreateDeviceId } from "../lib/device-fingerprint";

export default function StudentView() {
  const [, params] = useRoute("/session/:shortUrl");
  const shortUrl = params?.shortUrl;
  const { toast } = useToast();

  const [username, setUsername] = useState("");
  const [hasJoined, setHasJoined] = useState(false);
  const [participant, setParticipant] = useState<any>(null);
  const [code, setCode] = useState("# Write your code here...");
  const [language, setLanguage] = useState("python");
  const [executionResult, setExecutionResult] = useState<any>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [showExistingSessionDialog, setShowExistingSessionDialog] = useState(false);
  const [existingSessionInfo, setExistingSessionInfo] = useState<any>(null);
  const [deviceId] = useState(() => getOrCreateDeviceId());

  const { data: session } = useQuery({
    queryKey: ['/api/sessions', shortUrl],
    enabled: !!shortUrl
  });

  const { data: problems = [] } = useQuery<any[]>({
    queryKey: ['/api/problems'],
    enabled: hasJoined
  });

  const { sendMessage, lastMessage } = useWebSocket('/ws');

  // Handle WebSocket messages
  useEffect(() => {
    if (lastMessage) {
      try {
        const message = JSON.parse(lastMessage.data);
        
        if (message.type === 'force_disconnect' && message.payload?.username === username) {
          toast({ 
            title: "Session Closed", 
            description: message.payload.message,
            variant: "destructive"
          });
          // Reset to join screen
          setHasJoined(false);
          setParticipant(null);
        } else if (message.type === 'session_ended') {
          toast({ 
            title: "Session Ended", 
            description: message.payload.message,
            variant: "destructive"
          });
          setHasJoined(false);
          setParticipant(null);
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    }
  }, [lastMessage, username, toast]);

  const checkExistingSessionMutation = useMutation({
    mutationFn: async (data: { username: string; deviceId: string }) => {
      const response = await apiRequest("POST", "/api/sessions/check-existing", data);
      return response.json();
    },
    onSuccess: (data) => {
      if (data.hasExistingSession) {
        setExistingSessionInfo(data);
        setShowExistingSessionDialog(true);
      } else {
        // No existing session, proceed with join
        joinSessionMutation.mutate({ username: username.trim(), deviceId });
      }
    },
    onError: () => {
      toast({ title: "Failed to check existing sessions", variant: "destructive" });
    }
  });

  const forceCloseSessionMutation = useMutation({
    mutationFn: async (data: { username: string; existingParticipantId: string }) => {
      const response = await apiRequest("POST", "/api/sessions/force-close", data);
      return response.json();
    },
    onSuccess: () => {
      setShowExistingSessionDialog(false);
      // Proceed with joining the new session
      joinSessionMutation.mutate({ username: username.trim(), deviceId });
    },
    onError: () => {
      toast({ title: "Failed to close existing session", variant: "destructive" });
    }
  });

  const joinSessionMutation = useMutation({
    mutationFn: async (data: { username: string; deviceId: string }) => {
      if (!session?.id) throw new Error('No session available');
      const response = await apiRequest("POST", `/api/sessions/${session.id}/join`, data);
      return response.json();
    },
    onSuccess: (data) => {
      setParticipant(data);
      setHasJoined(true);
      
      // Join WebSocket room
      if (session?.id) {
        sendMessage({
          type: 'join_session',
          payload: { 
            sessionId: session.id, 
            participantId: data.id,
            role: 'student' 
          }
        });
      }

      toast({ title: "Successfully joined the session!" });
    },
    onError: () => {
      toast({ title: "Failed to join session", variant: "destructive" });
    }
  });

  const handleJoinSession = () => {
    if (!username.trim()) {
      toast({ title: "Please enter your username", variant: "destructive" });
      return;
    }
    // First check for existing sessions
    checkExistingSessionMutation.mutate({ username: username.trim(), deviceId });
  };

  const handleForceJoin = () => {
    if (existingSessionInfo?.participant) {
      forceCloseSessionMutation.mutate({ 
        username: existingSessionInfo.participant.username, 
        existingParticipantId: existingSessionInfo.participant.id 
      });
    }
  };

  const handleCodeChange = (newCode: string) => {
    setCode(newCode);
    
    // Send code update via WebSocket
    if (hasJoined && participant) {
      sendMessage({
        type: 'code_update',
        payload: { code: newCode }
      });
    }
  };

  const handleRunCode = async () => {
    setIsExecuting(true);
    
    // Update status to running
    sendMessage({
      type: 'status_update',
      payload: { status: 'running' }
    });

    try {
      const response = await fetch('/api/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language })
      });
      const result = await response.json();
      setExecutionResult(result);
    } catch (error) {
      setExecutionResult({
        error: 'Failed to execute code',
        output: null,
        executionTime: 0
      });
    } finally {
      setIsExecuting(false);
      
      // Update status back to idle
      sendMessage({
        type: 'status_update',
        payload: { status: 'idle' }
      });
    }
  };

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6 text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Session Not Found</h1>
            <p className="text-gray-600">
              The session you're looking for doesn't exist or has ended.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!hasJoined) {
    return (
      <>
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <Card className="w-full max-w-md mx-4">
            <CardContent className="pt-6">
              <div className="text-center mb-6">
                <Play className="w-12 h-12 text-primary mx-auto mb-4" />
                <h1 className="text-2xl font-bold text-gray-900 mb-2">Join Coding Session</h1>
                <p className="text-gray-600">Enter your name to join the collaborative session</p>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Your Name
                  </label>
                  <Input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your name"
                    onKeyPress={(e) => e.key === 'Enter' && handleJoinSession()}
                    data-testid="input-username"
                  />
                </div>
                
                <Button
                  onClick={handleJoinSession}
                  className="w-full"
                  disabled={joinSessionMutation.isPending || checkExistingSessionMutation.isPending}
                  data-testid="button-join-session"
                >
                  {joinSessionMutation.isPending || checkExistingSessionMutation.isPending ? "Joining..." : "Join Session"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <AlertDialog open={showExistingSessionDialog} onOpenChange={setShowExistingSessionDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-yellow-500" />
                Existing Session Detected
              </AlertDialogTitle>
              <AlertDialogDescription>
                You already have an active session open in another browser or tab. To join this session, you need to close the existing one first.
                <div className="mt-3 p-3 bg-gray-50 rounded-md">
                  <p className="text-sm text-gray-700">
                    <strong>Current session:</strong> {existingSessionInfo?.session?.shortUrl}
                  </p>
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-testid="button-cancel-join">Cancel</AlertDialogCancel>
              <AlertDialogAction 
                onClick={handleForceJoin}
                disabled={forceCloseSessionMutation.isPending}
                data-testid="button-force-join"
              >
                {forceCloseSessionMutation.isPending ? "Closing..." : "Close Existing & Join"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    );
  }

  // Get the first problem for demo purposes
  const currentProblem = problems[0];

  return (
    <div className="h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 flex-shrink-0">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Play className="text-primary text-xl mr-3" />
              <h1 className="text-xl font-bold text-gray-900">CodeCollab</h1>
              <Badge variant="secondary" className="ml-3 bg-secondary/10 text-secondary">
                Student
              </Badge>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-500">
                Connected as: <span className="font-medium">{participant?.username}</span>
              </span>
              <div className="w-2 h-2 bg-success rounded-full"></div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 flex">
        {/* Code Editor */}
        <div className="flex-1 flex flex-col">
          <div className="px-4 py-3 border-b border-gray-200 bg-white">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Code Editor</h3>
              <div className="flex items-center space-x-3">
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="python">Python</SelectItem>
                    <SelectItem value="java">Java</SelectItem>
                    <SelectItem value="javascript">JavaScript</SelectItem>
                    <SelectItem value="cpp">C++</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  onClick={handleRunCode}
                  disabled={isExecuting}
                  className="bg-secondary hover:bg-secondary/90"
                >
                  <Play className="mr-2 h-4 w-4" />
                  {isExecuting ? "Running..." : "Run Code"}
                </Button>
              </div>
            </div>
          </div>
          <CodeEditor
            code={code}
            language={language}
            onChange={handleCodeChange}
            readOnly={false}
          />
        </div>

        {/* Right Panel - Problem & Output */}
        <div className="w-1/3 bg-gray-50 border-l border-gray-200 flex flex-col">
          {/* Problem Statement */}
          <div className="flex-1 border-b border-gray-200 bg-white">
            <div className="px-4 py-3 border-b border-gray-200">
              <h3 className="font-semibold text-gray-900">Problem Statement</h3>
            </div>
            <div className="p-4 overflow-auto max-h-64">
              {currentProblem ? (
                <>
                  <h4 className="font-semibold text-gray-900 mb-3">{currentProblem.title}</h4>
                  <p className="text-gray-600 text-sm mb-4">{currentProblem.instructions}</p>
                  
                  {currentProblem.sampleInput && currentProblem.sampleOutput && (
                    <div className="mb-4">
                      <h5 className="font-medium text-gray-900 mb-2">Example:</h5>
                      <div className="bg-gray-100 rounded-lg p-3 font-mono text-sm">
                        <div><strong>Input:</strong> {currentProblem.sampleInput}</div>
                        <div><strong>Output:</strong> {currentProblem.sampleOutput}</div>
                      </div>
                    </div>
                  )}

                  {currentProblem.constraints && (
                    <div>
                      <h5 className="font-medium text-gray-900 mb-2">Constraints:</h5>
                      <div className="text-sm text-gray-600 space-y-1">
                        {Object.entries(currentProblem.constraints as Record<string, string>).map(([key, value]) => (
                          <div key={key}>• {value}</div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-gray-500 text-center py-8">
                  No problem assigned yet
                </div>
              )}
            </div>
          </div>

          {/* Output Panel */}
          <div className="flex-1">
            <div className="px-4 py-3 border-b border-gray-200 bg-white">
              <h3 className="font-semibold text-gray-900">Console Output</h3>
            </div>
            <CodeOutput result={executionResult} isExecuting={isExecuting} />
          </div>
        </div>
      </div>
    </div>
  );
}
