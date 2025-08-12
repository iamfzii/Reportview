import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Integrations from "@/pages/integrations";
import Templates from "@/pages/templates";
import Analytics from "@/pages/analytics";
import Settings from "@/pages/settings";
import Schedule from "@/pages/schedule";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/integrations" component={Integrations} />
      <Route path="/templates" component={Templates} />
      <Route path="/schedule" component={Schedule} />
      <Route path="/analytics" component={Analytics} />
      <Route path="/settings" component={Settings} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
