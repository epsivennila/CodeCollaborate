import { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Users, Terminal, Play, Circle, StopCircle } from "lucide-react";
import { useLocation } from "wouter";
import ParticipantsList from "../components/participants-list";
import CodeEditor from "../components/code-editor";
import CodeOutput from "../components/code-output";
import { useWebSocket } from "../hooks/use-websocket";
import { apiRequest } from "../lib/queryClient";
import { useToast } from "../hooks/use-toast";
import { type Participant } from "@shared/schema";

export default function AdminSession() {
  const [, params] = useRoute("/admin/session/:sessionId");
  const [, setLocation] = useLocation();
  const sessionId = params?.sessionId;
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedParticipant, setSelectedParticipant] = useState<Participant | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState("python");
  const [executionResult, setExecutionResult] = useState<any>(null);
  const [isExecuting, setIsExecuting] = useState(false);

  const { data: session } = useQuery({
    queryKey: ['/api/sessions', sessionId],
    enabled: !!sessionId
  });

  const { data: participants = [] } = useQuery<Participant[]>({
    queryKey: ['/api/sessions', sessionId, 'participants'],
    enabled: !!sessionId,
    refetchInterval: 2000 // Refresh every 2 seconds
  });

  // WebSocket connection for real-time updates
  const { sendMessage, lastMessage } = useWebSocket('/ws');

  useEffect(() => {
    if (sessionId) {
      sendMessage({
        type: 'join_session',
        payload: { sessionId, role: 'admin' }
      });
    }
  }, [sessionId, sendMessage]);

  useEffect(() => {
    if (lastMessage) {
      const message = JSON.parse(lastMessage.data);
      if (message.type === 'participant_code_updated' && selectedParticipant) {
        if (message.payload.participantId === selectedParticipant.id) {
          // Update the selected participant's code in real-time
          setSelectedParticipant(prev => prev ? {
            ...prev,
            code: message.payload.code
          } : null);
        }
      }
    }
  }, [lastMessage, selectedParticipant]);

  const handleExecuteCode = async () => {
    if (!selectedParticipant?.code) return;

    setIsExecuting(true);
    try {
      const response = await fetch('/api/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: selectedParticipant.code,
          language: selectedLanguage
        })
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
    }
  };

  const handleParticipantSelect = (participant: Participant) => {
    setSelectedParticipant(participant);
    setExecutionResult(null); // Clear previous execution results
  };

  const kickParticipantMutation = useMutation({
    mutationFn: async (participantId: string) => {
      const response = await apiRequest("DELETE", `/api/sessions/${sessionId}/participants/${participantId}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/sessions', sessionId, 'participants'] });
      toast({
        title: "Participant removed",
        description: "The participant has been kicked from the session.",
      });
      // Clear selection if kicked participant was selected
      if (selectedParticipant && participants.find(p => p.id === selectedParticipant.id) === undefined) {
        setSelectedParticipant(null);
      }
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to remove participant.",
        variant: "destructive",
      });
    }
  });

  const endSessionMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/sessions/${sessionId}/end`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Session ended",
        description: "The session has been successfully ended.",
      });
      setLocation('/');
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to end session.",
        variant: "destructive",
      });
    }
  });

  const handleKickParticipant = (participantId: string) => {
    kickParticipantMutation.mutate(participantId);
  };

  const handleEndSession = () => {
    if (confirm('Are you sure you want to end this session? All participants will be disconnected.')) {
      endSessionMutation.mutate();
    }
  };

  if (!session) {
    return <div>Loading...</div>;
  }

  return (
    <div className="h-screen flex flex-col">
      {/* Session Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 flex-shrink-0">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setLocation('/')}
                className="mr-4"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <h1 className="text-xl font-bold text-gray-900">Live Session</h1>
              <Badge variant="secondary" className="ml-3 bg-success/10 text-success">
                <Circle className="w-2 h-2 mr-1 fill-current" />
                Active
              </Badge>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-500 font-mono">
                Session ID: {session?.shortUrl || 'Loading...'}
              </span>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleEndSession}
                disabled={endSessionMutation.isPending}
                data-testid="button-end-session"
                className="flex items-center gap-2"
              >
                <StopCircle className="h-4 w-4" />
                {endSessionMutation.isPending ? "Ending..." : "End Session"}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Three Pane Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Pane - Participants List */}
        <div className="w-1/4 bg-white border-r border-gray-200 flex flex-col">
          <div className="px-4 py-3 border-b border-gray-200">
            <h3 className="font-semibold text-gray-900 flex items-center">
              <Users className="mr-2 h-4 w-4" />
              Participants 
              <span className="ml-2 text-sm text-gray-500">({participants.length})</span>
            </h3>
          </div>
          <ParticipantsList
            participants={participants}
            selectedParticipant={selectedParticipant}
            onParticipantSelect={handleParticipantSelect}
            onKickParticipant={handleKickParticipant}
            sessionId={sessionId}
          />
        </div>

        {/* Middle Pane - Code Viewer */}
        <div className="flex-1 flex flex-col">
          <div className="px-4 py-3 border-b border-gray-200 bg-white">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">
                Code - {selectedParticipant?.username || "Select a participant"}
              </h3>
              <div className="flex items-center space-x-3">
                <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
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
                  onClick={handleExecuteCode}
                  disabled={!selectedParticipant?.code || isExecuting}
                  className="bg-secondary hover:bg-secondary/90"
                >
                  <Play className="mr-2 h-4 w-4" />
                  {isExecuting ? "Executing..." : "Execute"}
                </Button>
              </div>
            </div>
          </div>
          <CodeEditor
            code={selectedParticipant?.code || "// Select a participant to view their code"}
            language={selectedLanguage}
            readOnly={true}
          />
        </div>

        {/* Right Pane - Output */}
        <div className="w-1/4 bg-gray-50 border-l border-gray-200 flex flex-col">
          <div className="px-4 py-3 border-b border-gray-200 bg-white">
            <h3 className="font-semibold text-gray-900 flex items-center">
              <Terminal className="mr-2 h-4 w-4" />
              Output
            </h3>
          </div>
          <CodeOutput result={executionResult} isExecuting={isExecuting} />
        </div>
      </div>
    </div>
  );
}
