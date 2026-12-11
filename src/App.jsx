import { Routes, Route, Link } from "react-router-dom";
import Home from "./components/Home";
import ReportDog from "./components/ReportDog";
import ReportsList from "./ReportsList.jsx";

function App() {
  return (
    <>
      <nav>
        <Link to="/">Home</Link> |{" "}
        <Link to="/report">Report Dog</Link> |{" "}
        <Link to="/reports">Reports</Link>
      </nav>

      <hr />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/report" element={<ReportDog />} />
        <Route path="/reports" element={<ReportsList />} />
      </Routes>
    </>
  );
}

export default App;