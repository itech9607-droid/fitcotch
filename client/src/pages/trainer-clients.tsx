import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Users, Plus, ChevronRight, Loader2, UserPlus } from "lucide-react";

export default function TrainerClientsPage() {
  const { toast } = useToast();
  const [connectEmail, setConnectEmail] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: clients, isLoading } = useQuery<any[]>({
    queryKey: ["/api/trainer/clients"],
  });

  const connectMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/trainer/clients/connect", { email: connectEmail });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trainer/clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Client connected!" });
      setConnectEmail("");
      setDialogOpen(false);
    },
    onError: (err: any) => {
      const rawMessage = err.message || "";
      const msg = rawMessage.includes("Client already connected") ? "Client already connected" :
                  rawMessage.includes("Maximum 10 clients allowed") ? "Maximum 10 clients allowed" :
                  rawMessage.includes("404") ? "Client not found" :
                  "Failed to connect";
      toast({ title: msg, variant: "destructive" });
    },
  });

  const activeClients = (clients || []).filter(c => c.status === "active");
  const pendingClients = (clients || []).filter(c => c.status === "pending");
  const limitReached = activeClients.length >= 10;

  if (isLoading) {
    return (
      <div className="space-y-4 pb-20 md:pb-0">
        <Skeleton className="h-8 w-48" />
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20" />)}
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-20 md:pb-0">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-clients-title">My Clients</h1>
          <p className="text-sm text-muted-foreground">{activeClients.length}/10 active clients</p>
          {limitReached && (
            <p className="text-xs text-destructive mt-1" data-testid="text-client-limit-reached">
              Client limit reached. Remove an existing client to add a new one.
            </p>
          )}
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1.5" disabled={limitReached} data-testid="button-add-client">
              <UserPlus className="h-4 w-4" />Add Client
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Connect with Client</DialogTitle>
              <DialogDescription>
                Enter the client's email address to send a connection request.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                placeholder="client@example.com"
                value={connectEmail}
                onChange={e => setConnectEmail(e.target.value)}
                data-testid="input-client-email"
              />
              <Button
                onClick={() => connectMutation.mutate()}
                disabled={!connectEmail || connectMutation.isPending}
                className="w-full"
                data-testid="button-connect-client"
              >
                {connectMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Connect"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {pendingClients.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Pending Connections</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {pendingClients.map((tc: any) => (
              <div key={tc.id} className="flex items-center gap-3 py-2 border-b last:border-0">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="text-xs bg-muted">{tc.client?.fullName?.[0] || "?"}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{tc.client?.fullName || tc.client?.email}</p>
                </div>
                <Badge variant="secondary">Pending</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {activeClients.length > 0 ? (
        <div className="grid gap-3">
          {activeClients.map((tc: any) => {
            const initials = tc.client?.fullName?.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2) || "?";
            return (
              <Link key={tc.id} href={`/trainer/clients/${tc.clientId}/overview`}>
                <Card className="hover-elevate cursor-pointer">
                  <CardContent className="p-4 flex items-start gap-4">
                    <Avatar className="h-10 w-10 mt-0.5">
                      <AvatarFallback className="bg-primary text-primary-foreground text-sm">{initials}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-medium truncate" data-testid={`text-client-${tc.clientId}`}>
                            {tc.client?.fullName || tc.client?.email}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">{tc.client?.email}</p>
                        </div>
                        <Badge variant="secondary" className="capitalize shrink-0" data-testid={`badge-client-goal-${tc.clientId}`}>
                          {tc.goal || "Not set"}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-3 gap-3 text-sm">
                        <div>
                          <p className="text-[11px] text-muted-foreground">Weight</p>
                          <p className="font-semibold" data-testid={`text-client-weight-${tc.clientId}`}>
                            {tc.currentWeight ? `${tc.currentWeight} kg` : "N/A"}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-muted-foreground">Workouts</p>
                          <p className="font-semibold" data-testid={`text-client-workouts-${tc.clientId}`}>{tc.weeklyWorkouts || 0}</p>
                        </div>
                        <div>
                          <p className="text-[11px] text-muted-foreground">Avg cals</p>
                          <p className="font-semibold" data-testid={`text-client-calories-${tc.clientId}`}>{tc.avgCalories || 0}</p>
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <Users className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-semibold mb-1">No Clients Yet</h3>
            <p className="text-sm text-muted-foreground mb-4">Connect with your first client to start coaching</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
