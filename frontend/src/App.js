import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { RoleProvider } from "@/context/RoleContext";
import Header from "@/components/Header";
import Profile from "@/pages/Profile";
import Evaluation from "@/pages/Evaluation";
import DevPlan from "@/pages/DevPlan";
import Kudos from "@/pages/Kudos";
import Analytics from "@/pages/Analytics";
import Team from "@/pages/Team";
import Resources from "@/pages/Resources";
import Campaigns from "@/pages/Campaigns";

function App() {
  return (
    <div className="App">
      <RoleProvider>
        <BrowserRouter>
          <Header />
          <main className="min-h-[calc(100vh-72px)] pb-20">
            <Routes>
              <Route path="/" element={<Profile />} />
              <Route path="/evaluation" element={<Evaluation />} />
              <Route path="/dev-plan" element={<DevPlan />} />
              <Route path="/kudos" element={<Kudos />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/team" element={<Team />} />
              <Route path="/resources" element={<Resources />} />
              <Route path="/campaigns" element={<Campaigns />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </main>
          <Toaster position="top-right" richColors />
        </BrowserRouter>
      </RoleProvider>
    </div>
  );
}

export default App;
