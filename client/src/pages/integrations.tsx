import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import Sidebar from "@/components/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Trash2, RefreshCw, Plus, ExternalLink, Settings } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

// Mock user ID
const CURRENT_USER_ID = "user-123";

interface Integration {
  id: string;
  type: string;
  name: string;
  isActive: boolean;
  lastSyncAt: string | null;
  metadata: any;
}

export default function Integrations() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [connectingType, setConnectingType] = useState<string | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  const { data: integrations, isLoading } = useQuery<Integration[]>({
    queryKey: ['/api/integrations', CURRENT_USER_ID],
  });

  const { data: projects } = useQuery({
    queryKey: ['/api/projects', CURRENT_USER_ID],
  });

  const connectIntegrationMutation = useMutation({
    mutationFn: async (type: string) => {
      // Get auth URL
      const authResponse = await apiRequest('GET', `/api/auth/${type}`);
      const { authUrl } = await authResponse.json();
      
      // Open popup for OAuth
      const popup = window.open(authUrl, 'oauth', 'width=500,height=600');
      
      return new Promise((resolve, reject) => {
        const checkClosed = setInterval(() => {
          if (popup?.closed) {
            clearInterval(checkClosed);
            // In a real app, you'd listen for the callback
            // For now, simulate success after popup closes
            setTimeout(() => {
              resolve({ type });
            }, 1000);
          }
        }, 1000);
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/integrations'] });
      toast({
        title: "Integration Connected",
        description: "Successfully connected to your project management tool.",
      });
    },
    onError: () => {
      toast({
        title: "Connection Failed",
        description: "Failed to connect integration. Please try again.",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setConnectingType(null);
    },
  });

  const syncProjectsMutation = useMutation({
    mutationFn: async (integrationId: string) => {
      const response = await apiRequest('POST', `/api/integrations/${integrationId}/sync`);
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/projects'] });
      queryClient.invalidateQueries({ queryKey: ['/api/integrations'] });
      toast({
        title: "Sync Complete",
        description: `Synced ${data.syncedProjects} projects successfully.`,
      });
    },
    onError: () => {
      toast({
        title: "Sync Failed",
        description: "Failed to sync projects. Please try again.",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setSyncingId(null);
    },
  });

  const deleteIntegrationMutation = useMutation({
    mutationFn: async (integrationId: string) => {
      await apiRequest('DELETE', `/api/integrations/${integrationId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/integrations'] });
      queryClient.invalidateQueries({ queryKey: ['/api/projects'] });
      toast({
        title: "Integration Removed",
        description: "Integration has been disconnected successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to remove integration. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleConnect = (type: string) => {
    setConnectingType(type);
    connectIntegrationMutation.mutate(type);
  };

  const handleSync = (integrationId: string) => {
    setSyncingId(integrationId);
    syncProjectsMutation.mutate(integrationId);
  };

  const handleDelete = (integrationId: string) => {
    if (confirm("Are you sure you want to disconnect this integration?")) {
      deleteIntegrationMutation.mutate(integrationId);
    }
  };

  const getIntegrationIcon = (type: string) => {
    const icons = {
      trello: "🔷",
      asana: "🔴",
      github: "⚫"
    };
    return icons[type as keyof typeof icons] || "🔗";
  };

  const getProjectCount = (integrationId: string) => {
    return Array.isArray(projects) ? projects.filter((p: any) => p.integrationId === integrationId).length || 0 : 0;
  };

  const availableIntegrations = [
    { type: "trello", name: "Trello", description: "Connect your Trello boards" },
    { type: "asana", name: "Asana", description: "Sync Asana projects and tasks" },
    { type: "github", name: "GitHub", description: "Track GitHub repositories" }
  ];

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar currentPath="/integrations" />
      
      <div className="flex-1 overflow-auto">
        <header className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Integrations</h1>
              <p className="text-gray-600">Connect your project management tools to automate reporting.</p>
            </div>
            <div className="flex items-center space-x-4">
              <Dialog>
                <DialogTrigger asChild>
                  <Button className="bg-primary-500 hover:bg-primary-600">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Integration
                  </Button>
                </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Connect New Integration</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  {availableIntegrations.map(({ type, name, description }) => (
                    <Card key={type} className="cursor-pointer hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <span className="text-2xl">{getIntegrationIcon(type)}</span>
                            <div>
                              <h4 className="font-medium">{name}</h4>
                              <p className="text-sm text-gray-600">{description}</p>
                            </div>
                          </div>
                          <Button
                            onClick={() => handleConnect(type)}
                            disabled={connectingType === type}
                            size="sm"
                          >
                            {connectingType === type ? (
                              <>
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-1"></div>
                                Connecting...
                              </>
                            ) : (
                              <>
                                <ExternalLink className="h-4 w-4 mr-1" />
                                Connect
                              </>
                            )}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </DialogContent>
              </Dialog>
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gray-300 rounded-full"></div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Demo User</p>
                  <p className="text-xs text-gray-500">Report Manager</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="p-6">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(3)].map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-6">
                    <div className="h-20 bg-gray-200 rounded"></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : integrations && integrations.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {integrations.map((integration) => (
                <Card key={integration.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="text-2xl">{getIntegrationIcon(integration.type)}</span>
                        <div>
                          <CardTitle className="text-lg">{integration.name}</CardTitle>
                          <p className="text-sm text-gray-600 capitalize">{integration.type}</p>
                        </div>
                      </div>
                      <Badge variant={integration.isActive ? "default" : "secondary"}>
                        {integration.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Connected Projects:</span>
                      <span className="font-medium">{getProjectCount(integration.id)}</span>
                    </div>
                    
                    {integration.lastSyncAt && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Last Sync:</span>
                        <span className="font-medium">
                          {new Date(integration.lastSyncAt).toLocaleDateString()}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-4 border-t">
                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleSync(integration.id)}
                          disabled={syncingId === integration.id}
                        >
                          {syncingId === integration.id ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-400"></div>
                          ) : (
                            <RefreshCw className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                        >
                          <Settings className="h-4 w-4" />
                        </Button>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(integration.id)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="text-center p-12">
              <div className="space-y-4">
                <div className="text-6xl">🔗</div>
                <h3 className="text-xl font-semibold">No Integrations Connected</h3>
                <p className="text-gray-600 max-w-md mx-auto">
                  Connect your project management tools to start generating automated reports.
                </p>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button className="bg-primary-500 hover:bg-primary-600">
                      <Plus className="h-4 w-4 mr-2" />
                      Add Your First Integration
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Connect Your First Integration</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      {availableIntegrations.map(({ type, name, description }) => (
                        <Card key={type} className="cursor-pointer hover:shadow-md transition-shadow">
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <span className="text-2xl">{getIntegrationIcon(type)}</span>
                                <div>
                                  <h4 className="font-medium">{name}</h4>
                                  <p className="text-sm text-gray-600">{description}</p>
                                </div>
                              </div>
                              <Button
                                onClick={() => handleConnect(type)}
                                disabled={connectingType === type}
                                size="sm"
                              >
                                {connectingType === type ? (
                                  <>
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-1"></div>
                                    Connecting...
                                  </>
                                ) : (
                                  <>
                                    <ExternalLink className="h-4 w-4 mr-1" />
                                    Connect
                                  </>
                                )}
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}
