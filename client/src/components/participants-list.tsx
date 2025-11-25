import { type Participant } from "@shared/schema";
import { Circle, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ParticipantsListProps {
  participants: Participant[];
  selectedParticipant: Participant | null;
  onParticipantSelect: (participant: Participant) => void;
  onKickParticipant?: (participantId: string) => void;
  sessionId?: string;
}

export default function ParticipantsList({ 
  participants, 
  selectedParticipant, 
  onParticipantSelect,
  onKickParticipant,
  sessionId
}: ParticipantsListProps) {
  const getStatusColor = (status: string | null) => {
    switch (status) {
      case 'writing': return 'bg-success';
      case 'running': return 'bg-primary';
      case 'idle': return 'bg-warning';
      default: return 'bg-gray-400';
    }
  };

  const getStatusText = (status: string | null) => {
    switch (status) {
      case 'writing': return 'Writing code...';
      case 'running': return 'Running code';
      case 'idle': return 'Idle';
      default: return 'Unknown';
    }
  };

  const getInitials = (username: string) => {
    return username
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (participants.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-500 text-sm">
        No participants yet
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {participants.map((participant) => (
        <div
          key={participant.id}
          className={`px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 transition-colors ${
            selectedParticipant?.id === participant.id 
              ? 'bg-blue-50 border-l-4 border-primary' 
              : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center flex-1" onClick={() => onParticipantSelect(participant)}>
              <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center mr-3">
                <span className="text-primary text-xs font-medium">
                  {getInitials(participant.username)}
                </span>
              </div>
              <div>
                <p className="font-medium text-gray-900 text-sm">
                  {participant.username}
                </p>
                <p className="text-xs text-gray-500">
                  {getStatusText(participant.status)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${getStatusColor(participant.status)}`} />
              {onKickParticipant && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onKickParticipant(participant.id);
                  }}
                  className="h-6 w-6 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                  data-testid={`button-kick-${participant.id}`}
                >
                  <UserX className="h-3 w-3" />
                </Button>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}