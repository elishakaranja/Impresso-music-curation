import { useState } from "react";
import Signup from "./Signup";
import Login from "./Login";

function App() {
  const [token, setToken] = useState(""); //to store JWT

  return (
    <div>
      <h1>Music App</h1>
      {!token ? (
        <>
          <Signup />
          <Login setToken={setToken} />
        </>
      ) : (
        <p>Logged in! Token stored, you can now access protected endpoints.</p>
      )}
    </div>
  );
}

export default App;
