import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import AdminHomepage from "./pages/admin-homepage";
import AdminSession from "./pages/admin-session";
import ProblemsManagement from "./pages/problems-management";
import StudentView from "./pages/student-view";
import NotFound from "./pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={AdminHomepage} />
      <Route path="/admin" component={AdminHomepage} />
      <Route path="/admin/session/:sessionId" component={AdminSession} />
      <Route path="/problems" component={ProblemsManagement} />
      <Route path="/session/:shortUrl" component={StudentView} />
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
