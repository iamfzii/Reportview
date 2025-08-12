import { Card, CardContent } from "@/components/ui/card";
import { TrendingUp, TrendingDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface StatsCardsProps {
  stats?: {
    activeProjects: number;
    reportsGenerated: number;
    automationRate: number;
    timeSaved: string;
  };
  isLoading: boolean;
  onInteraction: (action: string, metadata?: any) => void;
}

export default function StatsCards({ stats, isLoading, onInteraction }: StatsCardsProps) {
  const handleCardClick = (cardType: string) => {
    onInteraction('stats_card_click', { cardType });
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="pt-6">
              <Skeleton className="h-4 w-20 mb-2" />
              <Skeleton className="h-8 w-16 mb-4" />
              <Skeleton className="h-4 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const statsData = [
    {
      title: "Active Projects",
      value: stats?.activeProjects || 0,
      icon: "🚀",
      bgColor: "bg-blue-100",
      iconColor: "text-blue-600",
      trend: "+2 this week",
      trendUp: true,
      type: "projects"
    },
    {
      title: "Reports Generated", 
      value: stats?.reportsGenerated || 0,
      icon: "📄",
      bgColor: "bg-green-100",
      iconColor: "text-green-600",
      trend: "+12 this week",
      trendUp: true,
      type: "reports"
    },
    {
      title: "Automation Rate",
      value: `${stats?.automationRate || 0}%`,
      icon: "🤖",
      bgColor: "bg-purple-100",
      iconColor: "text-purple-600",
      trend: "+5% this week",
      trendUp: true,
      type: "automation"
    },
    {
      title: "Time Saved",
      value: stats?.timeSaved || "0h",
      icon: "⏰",
      bgColor: "bg-orange-100",
      iconColor: "text-orange-600",
      trend: "This week",
      trendUp: null,
      type: "time"
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {statsData.map((stat) => (
        <Card 
          key={stat.type} 
          className="hover:shadow-md transition-shadow cursor-pointer"
          onClick={() => handleCardClick(stat.type)}
        >
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">{stat.title}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
              </div>
              <div className={`w-12 h-12 ${stat.bgColor} rounded-lg flex items-center justify-center`}>
                <span className="text-xl">{stat.icon}</span>
              </div>
            </div>
            <div className="flex items-center mt-4">
              {stat.trendUp !== null && (
                <span className="text-green-600 text-sm flex items-center">
                  {stat.trendUp ? (
                    <TrendingUp className="w-3 h-3 mr-1" />
                  ) : (
                    <TrendingDown className="w-3 h-3 mr-1" />
                  )}
                  {stat.trend}
                </span>
              )}
              {stat.trendUp === null && (
                <span className="text-gray-500 text-sm">{stat.trend}</span>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
