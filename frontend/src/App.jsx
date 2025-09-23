import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { RoleProvider } from "./context/RoleContext";

function AppInner() {
  const { user } = useAuth();
  if (!user) return <Login />;
  return <Dashboard userRole={user.role || "admin"} />;
}

function App() {
  return (
    <AuthProvider>
      <RoleProvider>
        <AppInner />
      </RoleProvider>
    </AuthProvider>
  );
}

export default App;
