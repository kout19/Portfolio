import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useNavigate,
} from "react-router-dom";
import "react-quill/dist/quill.snow.css";
import Home from "./pages/Home";
import Blog from "./pages/Blog";
import AdminDashboard from "./admin/components/dashboard";
import ProtectedRoute from "./admin/components/protectedRoute";
import SingInForms from "./components/singin";
// import Chatbot from "./chatbot/Chatbot";
// import PostBlog from "./admin/components/postBlog";

const AdminLogin = () => {
  const navigate = useNavigate();
  return (
    <SingInForms
      visible
      onClose={() => navigate("/", { replace: true })}
    />
  );
};

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/admin/login" element={<AdminLogin />} />

        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
    </Router>
  );
}
export default App;
