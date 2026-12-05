import React from "react";
import { BrowserRouter as Router, Route, Routes} from 'react-router-dom'
import Login from "./pages/Form/Login.jsx";
import Register from "./pages/Form/Register.jsx";
import Home from "./pages/Home.jsx";

function AppRoutes() {
  return (
    <div>
      <Router>
        <Routes>
          <Route path="/" element={<Home/>} />
          <Route path="/login" element={<Login/>} />
          <Route path="/register" element={<Register/>} />
        </Routes>
      </Router>
    </div>
  );
}

export default AppRoutes;
