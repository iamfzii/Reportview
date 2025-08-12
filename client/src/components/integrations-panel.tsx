import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";

interface Integration {
  id: string;
  type: string;
  name: string;
  isActive: boolean;
  metadata?: any;
}

interface IntegrationsPanelProps {
  integrations?: Integration[];
  isLoading: boolean;
  onInteraction: (action: string, entityId?: string, metadata?: any) => void;
}

export default function IntegrationsPanel({ integrations, isLoading, onInteraction }: IntegrationsPanelProps) {
  const getIntegrationIcon = (type: string) => {
    const icons = {
      trello: "🔷",
      asana: "🔴", 
      github: "⚫"
    };
    return icons[type as keyof typeof icons] || "🔗";
  };

  const getIntegrationStats = (type: string, metadata: any) => {
    switch (type) {
      case "trello":
        return `${metadata?.boardCount || 3} boards connected`;
      case "asana":
        return `${metadata?.projectCount || 5} projects synced`;
      case "github":
        return `${metadata?.repoCount || 8} repositories tracked`;
      default:
        return "Connected";
    }
  };

  const handleIntegrationClick = (integration: Integration) => {
    onInteraction('integration_click', integration.id, { type: integration.type });
  };

  if (isLoading) {
    return (
      <div className="lg:col-span-1">
        <Card>
          <CardHeader className="pb-6">
            <div className="flex items-center justify-between">
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-8 w-16" />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <Skeleton className="h-16 w-full rounded-lg" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="lg:col-span-1">
      <Card>
        <CardHeader className="pb-6">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold text-gray-900">Connected Tools</CardTitle>
            <Link href="/integrations">
              <Button variant="ghost" size="sm" className="text-primary-600 font-medium hover:text-primary-700">
                Manage
              </Button>
            </Link>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {integrations && integrations.length > 0 ? (
            <>
              {integrations.slice(0, 3).map((integration) => (
                <div
                  key={integration.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors"
                  onClick={() => handleIntegrationClick(integration)}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
                      <span className="text-white text-sm">{getIntegrationIcon(integration.type)}</span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 capitalize">{integration.type}</p>
                      <p className="text-xs text-gray-600">
                        {getIntegrationStats(integration.type, integration.metadata)}
                      </p>
                    </div>
                  </div>
                  <Badge 
                    variant={integration.isActive ? "default" : "secondary"}
                    className={integration.isActive ? "bg-green-500 hover:bg-green-600" : ""}
                  >
                    <div className={`w-2 h-2 rounded-full ${integration.isActive ? 'bg-white' : 'bg-gray-400'} mr-1`}></div>
                    {integration.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
              ))}

              <Link href="/integrations">
                <button 
                  className="w-full p-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-primary-300 hover:text-primary-600 transition-colors flex items-center justify-center"
                  onClick={() => onInteraction('add_integration_click')}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Integration
                </button>
              </Link>
            </>
          ) : (
            <div className="text-center py-8">
              <div className="text-4xl mb-4">🔗</div>
              <p className="text-gray-600 mb-4">No integrations connected</p>
              <Link href="/integrations">
                <Button 
                  size="sm" 
                  className="bg-primary-500 hover:bg-primary-600"
                  onClick={() => onInteraction('add_first_integration_click')}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Integration
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
