import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { RoleProvider } from "./context/RoleContext";
import ForcePasswordChange from "./components/ForcePasswordChange";

function AppInner() {
  const { user, updateUser } = useAuth();

  if (!user) return <Login />;

  // Check if user needs to change password
  if (user.mustChangePassword) {
    return (
      <ForcePasswordChange
        onPasswordChanged={() => {
          // Update user object to clear the mustChangePassword flag
          updateUser({ mustChangePassword: false });
        }}
      />
    );
  }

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
