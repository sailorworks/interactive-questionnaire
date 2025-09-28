import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { StartScreen } from "./pages/StartScreen";
import { InteractiveQuestionnaire } from "./pages/InteractiveQuestionnaire";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<StartScreen />} />
        <Route
          path="/questionnaire/:bodyPart"
          element={<InteractiveQuestionnaire />}
        />
      </Routes>
    </Router>
  );
}

export default App;
