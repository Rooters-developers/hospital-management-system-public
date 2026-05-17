import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import PatientsPage from "./pages/PatientsPage";
import QueuePage from "./pages/QueuePage";
import ConsultationPage from "./pages/ConsultationPage";
import PharmacyPage from "./pages/PharmacyPage";
import MedicinesPage from "./pages/MedicinesPage";
import UsersPage from "./pages/UsersPage";
import NotificationsPage from "./pages/NotificationsPage";
import ReceiptPage from "./pages/ReceiptPage";
import PrescriptionPrintPage from "./pages/PrescriptionPrintPage";
import NotFound from "./pages/NotFound";
import ClinicLayout from "./components/ClinicLayout";

function Router() {
  return (
    <Switch>
      <Route path="/login" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />
      <Route path="/receipt/:tokenId" component={ReceiptPage} />
      <Route path="/prescription/:consultationId" component={PrescriptionPrintPage} />
      <Route path="/">
        <ClinicLayout>
          <DashboardPage />
        </ClinicLayout>
      </Route>
      <Route path="/patients">
        <ClinicLayout>
          <PatientsPage />
        </ClinicLayout>
      </Route>
      <Route path="/queue">
        <ClinicLayout>
          <QueuePage />
        </ClinicLayout>
      </Route>
      <Route path="/consultation/:tokenId">
        <ClinicLayout>
          <ConsultationPage />
        </ClinicLayout>
      </Route>
      <Route path="/pharmacy">
        <ClinicLayout>
          <PharmacyPage />
        </ClinicLayout>
      </Route>
      <Route path="/medicines">
        <ClinicLayout>
          <MedicinesPage />
        </ClinicLayout>
      </Route>
      <Route path="/users">
        <ClinicLayout>
          <UsersPage />
        </ClinicLayout>
      </Route>
      <Route path="/notifications">
        <ClinicLayout>
          <NotificationsPage />
        </ClinicLayout>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster richColors position="top-right" />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
