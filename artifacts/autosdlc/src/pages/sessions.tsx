import { useLocation } from "wouter";
import { useListSessions, getListSessionsQueryKey, useGetSessionStats, getGetSessionStatsQueryKey } from "@workspace/api-client-react";
import { formatDistanceToNow } from "date-fns";
import { Activity, Clock, FileCode, CheckCircle2, XCircle, Loader2, ShieldAlert, CheckCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function Sessions() {
  const [, setLocation] = useLocation();
  const { data: sessions, isLoading: isSessionsLoading } = useListSessions({
    query: { queryKey: getListSessionsQueryKey() }
  });
  
  const { data: stats } = useGetSessionStats({
    query: { queryKey: getGetSessionStatsQueryKey() }
  });

  if (isSessionsLoading) {
    return (
      <div className="p-8 max-w-5xl mx-auto flex justify-center py-20">
        <Loader2 className="animate-spin text-primary w-8 h-8" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6 animate-in fade-in">
      <div>
        <h1 className="text-2xl font-mono font-bold tracking-tight mb-2">Analysis History</h1>
        <p className="text-muted-foreground text-sm">Past execution logs and reports.</p>
      </div>
      
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-card">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Scans</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 text-2xl font-mono">{stats.total}</CardContent>
          </Card>
          <Card className="bg-card">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Active</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 text-2xl font-mono text-primary flex items-center gap-2">
              {stats.running} <Activity className="w-4 h-4" />
            </CardContent>
          </Card>
          <Card className="bg-card">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Findings</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 text-2xl font-mono">{stats.totalFindings}</CardContent>
          </Card>
          <Card className="bg-card">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-destructive" /> Critical
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 text-2xl font-mono text-destructive">{stats.criticalFindings}</CardContent>
          </Card>
        </div>
      )}

      <div className="grid gap-4">
        {sessions?.length === 0 ? (
          <div className="text-center p-12 border border-dashed border-border rounded-lg text-muted-foreground">
            No analysis sessions found. Start a new scan.
          </div>
        ) : (
          sessions?.map((session) => (
            <Card 
              key={session.id} 
              className="cursor-pointer hover:border-primary/50 transition-colors bg-card/50"
              onClick={() => setLocation(`/sessions/${session.id}`)}
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-secondary rounded-md">
                    <FileCode className="text-muted-foreground w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-medium text-foreground">{session.repoName}</h3>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                      <span className="flex items-center gap-1 font-mono">
                        <Clock className="w-3 h-3" />
                        {formatDistanceToNow(new Date(session.createdAt), { addSuffix: true })}
                      </span>
                      <span>&bull;</span>
                      <span className="font-mono">ID: {session.id.slice(0, 8)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  <div className="text-right hidden md:block">
                    <div className="text-sm font-medium font-mono text-primary">{session.progress}%</div>
                    <div className="text-xs text-muted-foreground w-32 bg-secondary h-1.5 rounded-full mt-1 overflow-hidden">
                      <div 
                        className="bg-primary h-full rounded-full transition-all duration-500" 
                        style={{ width: `${session.progress}%` }} 
                      />
                    </div>
                  </div>
                  
                  <Badge variant={
                    session.status === 'complete' ? 'default' : 
                    session.status === 'error' ? 'destructive' : 'secondary'
                  } className="w-24 justify-center">
                    {session.status === 'running' && <Loader2 className="w-3 h-3 animate-spin mr-1 inline" />}
                    {session.status === 'complete' && <CheckCircle2 className="w-3 h-3 mr-1 inline" />}
                    {session.status === 'error' && <XCircle className="w-3 h-3 mr-1 inline" />}
                    {session.status === 'pending' && <Clock className="w-3 h-3 mr-1 inline" />}
                    {session.status.toUpperCase()}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
