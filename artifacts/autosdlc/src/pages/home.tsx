import { useState } from "react";
import { useLocation } from "wouter";
import { useUploadCode, useCreateSession, UploadBodySourceType, CreateSessionBodySourceType } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Terminal, UploadCloud, GitBranch } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const uploadCode = useUploadCode();
  const createSession = useCreateSession();
  
  const [sourceType, setSourceType] = useState<UploadBodySourceType>(UploadBodySourceType.git);
  const [gitUrl, setGitUrl] = useState("");
  const [file, setFile] = useState<File | undefined>();

  const handleStart = async () => {
    if (sourceType === UploadBodySourceType.git && !gitUrl) {
      toast({ title: "Error", description: "Please enter a Git URL", variant: "destructive" });
      return;
    }
    if (sourceType === UploadBodySourceType.zip && !file) {
      toast({ title: "Error", description: "Please select a ZIP file", variant: "destructive" });
      return;
    }

    try {
      if (sourceType === UploadBodySourceType.git) {
        // Using createSession for git as an example to utilize the hook
        const session = await createSession.mutateAsync({
          data: {
            repoName: gitUrl.split('/').pop()?.replace('.git', '') || "unknown-repo",
            repoUrl: gitUrl,
            sourceType: CreateSessionBodySourceType.git
          }
        });
        setLocation(`/sessions/${session.id}`);
      } else {
        const sessionId = crypto.randomUUID();
        await uploadCode.mutateAsync({
          data: {
            sessionId,
            sourceType,
          }
        });
        setLocation(`/sessions/${sessionId}`);
      }
    } catch (err) {
      toast({ title: "Failed to start analysis", description: String(err), variant: "destructive" });
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8 animate-in fade-in">
      <div>
        <h1 className="text-3xl font-mono font-bold tracking-tight mb-2 flex items-center gap-3">
          <Terminal className="text-primary" /> Initialize Analysis
        </h1>
        <p className="text-muted-foreground">Upload a codebase to deploy the 9-agent analysis pipeline.</p>
      </div>

      <Card className="border-primary/20 bg-card/50">
        <CardHeader>
          <CardTitle>Source Configuration</CardTitle>
          <CardDescription>Provide access to the repository.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <RadioGroup 
            defaultValue={sourceType} 
            onValueChange={(val) => setSourceType(val as UploadBodySourceType)}
            className="grid grid-cols-2 gap-4"
          >
            <Label
              htmlFor="type-git"
              className={`flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground cursor-pointer ${
                sourceType === UploadBodySourceType.git ? "border-primary bg-primary/5" : ""
              }`}
            >
              <RadioGroupItem value={UploadBodySourceType.git} id="type-git" className="sr-only" />
              <GitBranch className="mb-3 h-6 w-6" />
              <span className="font-medium">Git URL</span>
            </Label>
            <Label
              htmlFor="type-zip"
              className={`flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground cursor-pointer ${
                sourceType === UploadBodySourceType.zip ? "border-primary bg-primary/5" : ""
              }`}
            >
              <RadioGroupItem value={UploadBodySourceType.zip} id="type-zip" className="sr-only" />
              <UploadCloud className="mb-3 h-6 w-6" />
              <span className="font-medium">ZIP Upload</span>
            </Label>
          </RadioGroup>

          {sourceType === UploadBodySourceType.git && (
            <div className="space-y-2">
              <Label>Repository URL</Label>
              <Input 
                placeholder="https://github.com/organization/repository" 
                value={gitUrl}
                onChange={(e) => setGitUrl(e.target.value)}
                className="font-mono"
              />
            </div>
          )}

          {sourceType === UploadBodySourceType.zip && (
            <div 
              className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-12 text-center cursor-pointer hover:bg-secondary/50 transition-colors"
              onClick={() => document.getElementById('zip-upload')?.click()}
            >
              <input 
                type="file" 
                id="zip-upload" 
                className="hidden" 
                accept=".zip" 
                onChange={(e) => setFile(e.target.files?.[0] || undefined)} 
              />
              <UploadCloud className="mx-auto h-8 w-8 text-muted-foreground mb-4" />
              <p className="text-sm font-medium">{file ? file.name : "Click to upload or drag and drop"}</p>
              <p className="text-xs text-muted-foreground mt-1">.zip files only</p>
            </div>
          )}

          <Button 
            className="w-full font-mono text-sm" 
            size="lg" 
            onClick={handleStart}
            disabled={uploadCode.isPending || createSession.isPending}
          >
            {(uploadCode.isPending || createSession.isPending) ? "INITIALIZING PIPELINE..." : "DEPLOY AGENTS"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
