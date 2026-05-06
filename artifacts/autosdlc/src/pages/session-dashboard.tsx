import { useEffect, useState, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { 
  useGetSession, getGetSessionQueryKey, 
  useGetSessionAgents, getGetSessionAgentsQueryKey 
} from "@workspace/api-client-react";
import type { AgentState } from "@workspace/api-client-react";
import { AgentStatus } from "@workspace/api-client-react";
import { Terminal, Activity, FileText, CheckCircle2, Loader2, XCircle, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

export default function SessionDashboard() {
  const params = useParams<{ id: string }>();
  const id = params.id as string;
  const [, setLocation] = useLocation();

  const { data: initialSession } = useGetSession(id, { 
    query: { enabled: !!id, queryKey: getGetSessionQueryKey(id) } 
  });
  
  const { data: initialAgents } = useGetSessionAgents(id, {
    query: { enabled: !!id, queryKey: getGetSessionAgentsQueryKey(id) }
  });

  const [session, setSession] = useState(initialSession);
  const [agents, setAgents] = useState<AgentState[]>(initialAgents || []);

  useEffect(() => {
    if (initialSession) setSession(initialSession);
  }, [initialSession]);

  useEffect(() => {
    if (initialAgents) setAgents(initialAgents);
  }, [initialAgents]);

  useEffect(() => {
    if (!id) return;
    
    // Connect WebSocket
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}/api/ws/${id}`;
    
    let ws: WebSocket;
    let fallbackInterval: NodeJS.Timeout;
    
    try {
      ws = new WebSocket(wsUrl);
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.event === "agent_progress" && data.agentState) {
            setAgents(prev => {
              const newAgents = [...prev];
              const idx = newAgents.findIndex(a => a.agent === data.agent);
              if (idx >= 0) {
                newAgents[idx] = { ...newAgents[idx], ...data.agentState };
              }
              return newAgents;
            });
            if (data.session) setSession(data.session);
          }
        } catch (e) {}
      };
    } catch (e) {
      console.warn("WebSocket fallback");
    }

    return () => {
      if (ws) ws.close();
      if (fallbackInterval) clearInterval(fallbackInterval);
    };
  }, [id]);

  if (!session) {
    return <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-primary" /></div>;
  }

  const phases = [
    { phase: 1, name: "Architecture", agents: ["architect"] },
    { phase: 2, name: "Code & Complexity", agents: ["coder", "complexity"] },
    { phase: 3, name: "Testing & Vision", agents: ["test_gen", "vision"] },
    { phase: 4, name: "Security & Review", agents: ["security", "patcher", "reviewer"] },
    { phase: 5, name: "Deployment", agents: ["deployer"] },
  ];

  const getAgentInfo = (agentName: string) => {
    return agents.find(a => a.agent === agentName);
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-mono font-bold tracking-tight flex items-center gap-3">
            <Activity className="text-primary" /> Session: {session.repoName}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">ID: {session.id}</p>
        </div>
        <div className="flex gap-4 items-center">
          {session.status === 'complete' && (
            <Button onClick={() => setLocation(`/sessions/${session.id}/report`)}>
              <FileText className="mr-2 w-4 h-4" /> View Report
            </Button>
          )}
        </div>
      </div>

      <Card className="bg-card/50 border-primary/20">
        <CardContent className="p-6">
          <div className="flex justify-between items-end mb-2">
            <div className="text-sm font-medium">Overall Progress</div>
            <div className="text-xl font-mono font-bold text-primary">{session.progress}%</div>
          </div>
          <Progress value={session.progress} className="h-2" />
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {phases.map((phaseGroup) => (
          <Card key={phaseGroup.phase} className="bg-card">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold tracking-wider text-muted-foreground uppercase flex items-center justify-between">
                Phase {phaseGroup.phase}
                <span className="text-foreground normal-case">{phaseGroup.name}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {phaseGroup.agents.map(agentName => {
                const info = getAgentInfo(agentName);
                const status = info?.status || 'waiting';
                
                return (
                  <div key={agentName} className="p-4 border-b border-border/50 last:border-0 flex items-start gap-4">
                    <div className="mt-0.5">
                      {status === 'waiting' && <Clock className="w-4 h-4 text-muted-foreground" />}
                      {status === 'running' && <Loader2 className="w-4 h-4 text-primary animate-spin" />}
                      {status === 'complete' && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                      {status === 'error' && <XCircle className="w-4 h-4 text-destructive" />}
                      {status === 'skipped' && <Clock className="w-4 h-4 text-muted-foreground opacity-50" />}
                    </div>
                    <div className="flex-1">
                      <div className="font-mono text-sm font-semibold text-foreground uppercase">
                        {agentName}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1 line-clamp-2 min-h-[2.5rem]">
                        {info?.message || "Waiting to start..."}
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
