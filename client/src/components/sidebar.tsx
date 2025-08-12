import { Link, useLocation } from "wouter";
import { BarChart3, Plug, FileText, Calendar, TrendingUp, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarProps {
  currentPath: string;
}

export default function Sidebar({ currentPath }: SidebarProps) {
  const [location] = useLocation();

  const navigation = [
    { name: "Dashboard", href: "/", icon: BarChart3, current: location === "/" },
    { name: "Integrations", href: "/integrations", icon: Plug, current: location === "/integrations" },
    { name: "Report Templates", href: "/templates", icon: FileText, current: location === "/templates" },
    { name: "Schedule", href: "/schedule", icon: Calendar, current: location === "/schedule" },
    { name: "Analytics", href: "/analytics", icon: TrendingUp, current: location === "/analytics" },
    { name: "Settings", href: "/settings", icon: Settings, current: location === "/settings" },
  ];

  return (
    <div className="w-64 bg-white shadow-lg border-r border-gray-200">
      {/* Logo */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
            <BarChart3 className="text-white text-sm" />
          </div>
          <h1 className="text-xl font-bold text-gray-900">ReportFlow</h1>
        </div>
      </div>
      
      {/* Navigation */}
      <nav className="p-4">
        <ul className="space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center space-x-3 px-3 py-2 rounded-lg font-medium transition-colors",
                    item.current
                      ? "text-primary-600 bg-primary-50"
                      : "text-gray-700 hover:bg-gray-100"
                  )}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>


    </div>
  );
}
