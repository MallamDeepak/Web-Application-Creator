import { useEffect, useState } from "react";
import { useParams } from "wouter";
import { useGetReport, getGetReportQueryKey, useGetFindings, getGetFindingsQueryKey } from "@workspace/api-client-react";
import { GetFindingsSeverity } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileText, ShieldAlert, ActivitySquare, Code2, TerminalSquare, AlertTriangle, CheckCircle2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

export default function SessionReport() {
  const params = useParams<{ id: string }>();
  const id = params.id as string;
  const [severityFilter, setSeverityFilter] = useState<GetFindingsSeverity | "all">("all");

  const { data: report, isLoading: isReportLoading } = useGetReport(id, {
    query: { enabled: !!id, queryKey: getGetReportQueryKey(id) }
  });

  const { data: findings } = useGetFindings(id, 
    severityFilter === "all" ? undefined : { severity: severityFilter }, 
    { query: { enabled: !!id, queryKey: getGetFindingsQueryKey(id, severityFilter === "all" ? undefined : { severity: severityFilter }) } }
  );

  const [Mermaid, setMermaid] = useState<any>(null);

  useEffect(() => {
    import("mermaid").then((m) => {
      m.default.initialize({ startOnLoad: true, theme: 'dark' });
      setMermaid(m.default);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (Mermaid && report?.mermaidDiagram) {
      setTimeout(() => {
        Mermaid.contentLoaded();
      }, 100);
    }
  }, [Mermaid, report?.mermaidDiagram]);

  if (isReportLoading) {
    return <div className="p-8 flex justify-center py-20"><ActivitySquare className="animate-spin text-primary" /></div>;
  }

  if (!report) {
    return <div className="p-8 text-center text-muted-foreground">Report not found.</div>;
  }

  const getSeverityColor = (sev: string) => {
    switch(sev.toLowerCase()) {
      case 'critical': return 'bg-red-500/20 text-red-500 border-red-500/50';
      case 'high': return 'bg-orange-500/20 text-orange-500 border-orange-500/50';
      case 'medium': return 'bg-yellow-500/20 text-yellow-500 border-yellow-500/50';
      case 'low': return 'bg-blue-500/20 text-blue-500 border-blue-500/50';
      default: return 'bg-gray-500/20 text-gray-500 border-gray-500/50';
    }
  };

  const getSeverityBorder = (sev: string) => {
    switch(sev.toLowerCase()) {
      case 'critical': return '#ef4444';
      case 'high': return '#f97316';
      case 'medium': return '#eab308';
      case 'low': return '#3b82f6';
      default: return '#6b7280';
    }
  };

  const complexityData = report.complexityReport?.hotspots?.map(h => ({
    name: h.file.split('/').pop() || h.file,
    complexity: h.complexity
  })) || [];

  const testCoverageData = [
    { name: 'Passed', value: report.testCoverage?.passed || 0, color: '#22c55e' },
    { name: 'Failed', value: report.testCoverage?.failed || 0, color: '#ef4444' }
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 animate-in fade-in">
      <div className="mb-8 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-mono font-bold tracking-tight">Analysis Report</h1>
          <p className="text-muted-foreground mt-2 font-mono text-sm">Target: {report.session.repoName}</p>
        </div>
        <div className="flex flex-col items-end">
          <Badge variant="outline" className="px-3 py-1 font-mono">
            {report.session.status.toUpperCase()}
          </Badge>
          <div className="text-xs text-muted-foreground mt-2 font-mono">
            ID: {report.sessionId}
          </div>
        </div>
      </div>

      <Tabs defaultValue="architecture" className="w-full">
        <TabsList className="mb-6 bg-card border border-border h-auto p-1 w-full justify-start overflow-x-auto">
          <TabsTrigger value="architecture" className="py-2 px-4"><FileText className="w-4 h-4 mr-2" /> Architecture</TabsTrigger>
          <TabsTrigger value="security" className="py-2 px-4"><ShieldAlert className="w-4 h-4 mr-2" /> Security Findings</TabsTrigger>
          <TabsTrigger value="quality" className="py-2 px-4"><ActivitySquare className="w-4 h-4 mr-2" /> Code Quality</TabsTrigger>
          <TabsTrigger value="deployment" className="py-2 px-4"><TerminalSquare className="w-4 h-4 mr-2" /> Deployment Artifacts</TabsTrigger>
          <TabsTrigger value="accessibility" className="py-2 px-4"><AlertTriangle className="w-4 h-4 mr-2" /> Accessibility</TabsTrigger>
        </TabsList>

        <TabsContent value="architecture" className="space-y-6">
          <Card className="bg-card">
            <CardHeader>
              <CardTitle>System Architecture</CardTitle>
              <CardDescription>Reverse-engineered diagram.</CardDescription>
            </CardHeader>
            <CardContent>
              {report.mermaidDiagram ? (
                <div className="bg-secondary/30 p-6 rounded-lg overflow-auto flex justify-center border border-border/50">
                  <pre className="mermaid bg-transparent m-0 p-0">{report.mermaidDiagram}</pre>
                </div>
              ) : (
                <div className="text-center p-8 text-muted-foreground border border-dashed border-border rounded">No architecture diagram generated.</div>
              )}
            </CardContent>
          </Card>
          
          <Card className="bg-card">
            <CardHeader>
              <CardTitle>Technical Specification</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="whitespace-pre-wrap font-mono text-sm bg-secondary/50 border border-border/50 p-6 rounded-lg overflow-auto text-foreground/90">
                {report.techSpec || "No tech spec available."}
              </pre>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-4">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold tracking-tight">Vulnerabilities Detected</h2>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Filter:</span>
              <Select value={severityFilter} onValueChange={(val: any) => setSeverityFilter(val)}>
                <SelectTrigger className="w-[150px] font-mono text-xs">
                  <SelectValue placeholder="Severity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">ALL</SelectItem>
                  <SelectItem value="critical">CRITICAL</SelectItem>
                  <SelectItem value="high">HIGH</SelectItem>
                  <SelectItem value="medium">MEDIUM</SelectItem>
                  <SelectItem value="low">LOW</SelectItem>
                  <SelectItem value="info">INFO</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          {(!findings || findings.length === 0) ? (
            <Card className="bg-card">
              <CardContent className="p-12 text-center text-muted-foreground flex flex-col items-center">
                <CheckCircle2 className="w-12 h-12 text-green-500/80 mb-4" />
                <p className="font-medium text-foreground">System Secure</p>
                <p className="text-sm mt-1">No security findings matching the criteria.</p>
              </CardContent>
            </Card>
          ) : (
            findings.map(finding => (
              <Card key={finding.id} className="border-l-4 bg-card" style={{ borderLeftColor: getSeverityBorder(finding.severity)}}>
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <Badge variant="outline" className={getSeverityColor(finding.severity)}>
                          {finding.severity.toUpperCase()}
                        </Badge>
                        <span className="font-mono text-sm font-bold text-foreground/90">{finding.type}</span>
                        {finding.cweId && <span className="font-mono text-xs text-muted-foreground px-2 py-0.5 bg-secondary rounded">{finding.cweId}</span>}
                      </div>
                      <h3 className="font-semibold text-lg">{finding.title}</h3>
                    </div>
                  </div>
                  <p className="text-muted-foreground text-sm mb-4 leading-relaxed">{finding.description}</p>
                  {finding.file && (
                    <div className="bg-secondary/80 px-3 py-2 rounded font-mono text-xs text-muted-foreground inline-flex items-center gap-2 border border-border/50">
                      <Code2 className="w-4 h-4 text-primary" />
                      {finding.file} <span className="text-foreground/50">{finding.line && `:${finding.line}`}</span>
                    </div>
                  )}
                  {finding.patch && (
                    <div className="mt-5">
                      <p className="text-sm font-semibold mb-2 flex items-center gap-2 text-primary">
                        <TerminalSquare className="w-4 h-4" /> Suggested Patch
                      </p>
                      <pre className="bg-background border border-border p-4 rounded-md overflow-auto font-mono text-xs text-green-400">
                        {finding.patch}
                      </pre>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="quality" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="bg-card">
              <CardHeader>
                <CardTitle>Complexity Metrics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="bg-secondary/50 border border-border/50 p-4 rounded-lg">
                    <div className="text-sm text-muted-foreground mb-1 font-mono uppercase tracking-wider text-[10px]">Average</div>
                    <div className="text-3xl font-mono text-primary">{report.complexityReport?.avgComplexity || 0}</div>
                  </div>
                  <div className="bg-secondary/50 border border-border/50 p-4 rounded-lg">
                    <div className="text-sm text-muted-foreground mb-1 font-mono uppercase tracking-wider text-[10px]">Maximum</div>
                    <div className="text-3xl font-mono text-destructive">{report.complexityReport?.maxComplexity || 0}</div>
                  </div>
                </div>
                
                {complexityData.length > 0 && (
                  <div className="h-[250px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={complexityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                        <XAxis dataKey="name" stroke="#888" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis stroke="#888" fontSize={12} tickLine={false} axisLine={false} />
                        <RechartsTooltip 
                          contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc', borderRadius: '6px' }}
                          cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                        />
                        <Bar dataKey="complexity" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
            
            <Card className="bg-card">
              <CardHeader>
                <CardTitle>Test Coverage</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col items-center justify-center h-[300px]">
                  <div className="text-5xl font-mono font-bold text-primary mb-6">
                    {report.testCoverage?.percentage || 0}%
                  </div>
                  {report.testCoverage?.totalTests > 0 ? (
                    <div className="h-[200px] w-full relative">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={testCoverageData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {testCoverageData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <RechartsTooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '6px' }} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none flex-col">
                        <span className="text-xs text-muted-foreground font-mono">TOTAL</span>
                        <span className="text-lg font-bold font-mono">{report.testCoverage.totalTests}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-muted-foreground text-sm">No tests found.</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="deployment" className="space-y-6">
           <Card className="bg-card">
            <CardHeader className="border-b border-border/50 pb-4">
              <CardTitle className="text-lg flex items-center gap-2"><Code2 className="w-5 h-5 text-primary" /> Docker Compose</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <pre className="bg-background border border-border p-6 rounded-lg font-mono text-sm overflow-auto text-primary/90">
                {report.deployArtifacts?.dockerComposeYaml || "No docker-compose artifact available."}
              </pre>
            </CardContent>
          </Card>
          
          <Card className="bg-card">
            <CardHeader className="border-b border-border/50 pb-4">
              <CardTitle className="text-lg flex items-center gap-2"><TerminalSquare className="w-5 h-5 text-primary" /> Deployment Guide</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <pre className="bg-background border border-border p-6 rounded-lg font-sans text-sm whitespace-pre-wrap overflow-auto leading-relaxed">
                {report.deployArtifacts?.deploymentGuide || "No deployment guide available."}
              </pre>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="accessibility" className="space-y-6">
          <Card className="bg-card">
            <CardHeader>
              <CardTitle>WCAG Compliance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-8 mb-8 bg-secondary/30 p-6 rounded-lg border border-border/50">
                <div className="text-center">
                  <div className="text-xs font-mono text-muted-foreground mb-1 uppercase tracking-wider">Score</div>
                  <div className="text-4xl font-mono text-primary font-bold">{report.wcagReport?.score || 0}</div>
                </div>
                <div className="h-12 w-px bg-border"></div>
                <div className="text-center">
                  <div className="text-xs font-mono text-muted-foreground mb-1 uppercase tracking-wider">Level</div>
                  <Badge variant="outline" className="text-lg px-4 py-1 bg-background">{report.wcagReport?.level || "N/A"}</Badge>
                </div>
              </div>
              
              {report.wcagReport?.issues?.length > 0 ? (
                <div className="space-y-4">
                  <h3 className="font-semibold mb-4">Detected Issues</h3>
                  {report.wcagReport.issues.map((issue, idx) => (
                    <div key={idx} className="flex gap-4 p-4 border border-border rounded-lg bg-background">
                      <div className="mt-0.5">
                        <AlertTriangle className={issue.severity === 'critical' || issue.severity === 'high' ? "text-destructive w-5 h-5" : "text-yellow-500 w-5 h-5"} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono font-bold text-sm">{issue.criterion}</span>
                          <Badge variant="outline" className="text-[10px] h-5 px-1.5">{issue.severity}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{issue.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center p-8 text-muted-foreground flex flex-col items-center">
                  <CheckCircle2 className="w-8 h-8 text-green-500 mb-3" />
                  No accessibility issues found.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
