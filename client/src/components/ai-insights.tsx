import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Brain, Clock, TrendingUp, Lightbulb } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface AIInsightsProps {
  insights?: {
    optimalSendTime: string;
    popularContent: string;
    recommendation: string;
    engagementTrends?: any;
  };
  isLoading: boolean;
  onInteraction: (action: string, metadata?: any) => void;
}

export default function AIInsights({ insights, isLoading, onInteraction }: AIInsightsProps) {
  const handleInsightClick = (type: string) => {
    onInteraction('ai_insight_click', { type });
  };

  if (isLoading) {
    return (
      <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl border border-purple-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <Skeleton className="w-10 h-10 rounded-lg" />
            <div>
              <Skeleton className="h-6 w-40 mb-2" />
              <Skeleton className="h-4 w-60" />
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <Skeleton className="h-24 w-full rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const insightCards = [
    {
      icon: Clock,
      iconColor: "text-purple-600",
      title: "Optimal Send Time",
      value: insights?.optimalSendTime || "Tuesday 10AM",
      description: "Based on subscriber engagement",
      borderColor: "border-purple-100",
      type: "send_time"
    },
    {
      icon: TrendingUp,
      iconColor: "text-blue-600", 
      title: "Popular Content",
      value: insights?.popularContent || "Bug Fixes",
      description: "Most viewed report section",
      borderColor: "border-blue-100",
      type: "popular_content"
    },
    {
      icon: Lightbulb,
      iconColor: "text-green-600",
      title: "Recommendation", 
      value: insights?.recommendation || "Add milestone tracking",
      description: "To increase engagement by 23%",
      borderColor: "border-green-100",
      type: "recommendation"
    }
  ];

  return (
    <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl border border-purple-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
            <Brain className="text-white w-5 h-5" />
          </div>
          <div>
            <CardTitle className="text-lg font-semibold text-gray-900">AI Learning Insights</CardTitle>
            <p className="text-sm text-gray-600">Based on your usage patterns and preferences</p>
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {insightCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card
              key={card.type}
              className={`cursor-pointer hover:shadow-md transition-shadow bg-white border ${card.borderColor}`}
              onClick={() => handleInsightClick(card.type)}
            >
              <CardContent className="p-4">
                <div className="flex items-center space-x-3 mb-3">
                  <Icon className={`w-5 h-5 ${card.iconColor}`} />
                  <h4 className="font-medium text-gray-900">{card.title}</h4>
                </div>
                <p className={`text-2xl font-bold mb-1 ${card.iconColor}`}>{card.value}</p>
                <p className="text-sm text-gray-600">{card.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
