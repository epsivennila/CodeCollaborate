import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";
import { Play, Puzzle, Settings, LogOut, Rocket, Edit, Circle, Users, Clock } from "lucide-react";
import SessionURLPopup from "../components/session-url-popup";
import { apiRequest } from "../lib/queryClient";

export default function AdminHomepage() {
  const [, setLocation] = useLocation();
  const [showSessionPopup, setShowSessionPopup] = useState(false);
  const [currentSession, setCurrentSession] = useState<any>(null);

  // Get active sessions for this admin
  const { data: activeSessions = [] } = useQuery({
    queryKey: ['/api/admin/admin-id/sessions/active'],
    refetchInterval: 5000 // Check every 5 seconds
  });

  const hasActiveSession = activeSessions.length > 0;

  const handleStartSession = async () => {
    if (hasActiveSession) {
      alert("You already have an active session. Please end it before starting a new one.");
      return;
    }
    
    try {
      const response = await apiRequest("POST", "/api/sessions", {
        adminId: "admin-id" // In real app, get from auth context
      });
      const session = await response.json();
      setCurrentSession(session);
      setShowSessionPopup(true);
    } catch (error) {
      console.error("Failed to create session:", error);
    }
  };

  const handleJoinSession = () => {
    if (currentSession) {
      setLocation(`/admin/session/${currentSession.id}`);
      setShowSessionPopup(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Play className="text-primary text-2xl mr-3" />
              <h1 className="text-2xl font-bold text-gray-900">CodeCollab</h1>
              <Badge variant="secondary" className="ml-3 bg-primary/10 text-primary">
                Teacher
              </Badge>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-500">Prof. Sarah Johnson</span>
              <Button variant="ghost" size="icon">
                <Settings className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon">
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">Welcome to Your Teaching Dashboard</h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Start collaborative coding sessions or manage your problem sets to enhance student learning.
          </p>
        </div>

        {/* Action Cards */}
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Start New Session Card */}
          <Card className="p-8 hover:shadow-xl transition-shadow duration-300">
            <CardContent className="text-center p-0">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <Play className="text-primary text-2xl" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Start New Session</h3>
              <p className="text-gray-600 mb-8">
                Create a new collaborative coding session and get a shareable link for your students.
              </p>
              <Button
                onClick={handleStartSession}
                disabled={hasActiveSession}
                className="w-full bg-primary hover:bg-primary/90 text-white font-semibold py-4 px-6 rounded-xl transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                data-testid="button-start-session"
              >
                <Rocket className="mr-2 h-4 w-4" />
                {hasActiveSession ? "Session Active" : "Start Session"}
              </Button>
              {hasActiveSession && (
                <p className="text-sm text-amber-600 mt-2">
                  You have an active session. End it before starting a new one.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Problems Card */}
          <Card className="p-8 hover:shadow-xl transition-shadow duration-300">
            <CardContent className="text-center p-0">
              <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <Puzzle className="text-accent text-2xl" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Manage Problems</h3>
              <p className="text-gray-600 mb-8">
                Create, edit, or delete coding problems for your sessions and assignments.
              </p>
              <Button
                onClick={() => setLocation('/problems')}
                className="w-full bg-accent hover:bg-accent/90 text-white font-semibold py-4 px-6 rounded-xl transition-colors duration-200"
              >
                <Edit className="mr-2 h-4 w-4" />
                Manage Problems
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Live Sessions */}
        {hasActiveSession && (
          <div className="mt-16">
            <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
              <Circle className="w-3 h-3 text-green-500 fill-current mr-2" />
              Live Sessions
            </h3>
            <div className="space-y-4">
              {activeSessions.map((session: any) => (
                <Card key={session.id} className="border-l-4 border-l-green-500">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                          <Play className="text-green-600 h-6 w-6" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">Active Coding Session</p>
                          <p className="text-sm text-gray-500 flex items-center mt-1">
                            <Users className="w-4 h-4 mr-1" />
                            Session ID: {session.shortUrl}
                            <Clock className="w-4 h-4 ml-4 mr-1" />
                            Started: {new Date(session.createdAt).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant="secondary" className="bg-green-100 text-green-800">
                          <Circle className="w-2 h-2 mr-1 fill-current" />
                          Active
                        </Badge>
                        <Button
                          onClick={() => setLocation(`/admin/session/${session.id}`)}
                          variant="outline"
                          size="sm"
                          data-testid={`button-join-session-${session.id}`}
                        >
                          Join Session
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Session URL Popup */}
      {showSessionPopup && currentSession && (
        <SessionURLPopup
          session={currentSession}
          onClose={() => setShowSessionPopup(false)}
          onJoinSession={handleJoinSession}
        />
      )}
    </div>
  );
}
