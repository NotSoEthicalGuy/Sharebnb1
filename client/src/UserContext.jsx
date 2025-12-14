// This file manages the logged-in user state for the whole app
// Any component can access the current user through this context

import { createContext, useEffect, useState } from "react";
import axios from "axios";

export const UserContext = createContext({});

// This component wraps the entire app and keeps track of who's logged in
export function UserContextProvider({ children }) {
  const [user, setUser] = useState(null); // The current user (null if not logged in)
  const [ready, setReady] = useState(false); // Whether we've finished checking if user is logged in

  // When the app loads, check if there's a logged-in user
  useEffect(() => {
    if (!user) {
      axios
        .get("/api/profile")
        .then(({ data }) => {
          console.log('Profile API response:', data);
          // If we got valid user data, save it
          if (data && data.success === true && data.data) {
            console.log('Setting user:', data.data);
            setUser(data.data);
          } else {
            // No user data means not logged in
            console.log('No valid user data, setting user to null');
            setUser(null);
          }
        })
        .catch((error) => {
          // If there's an error, user is not logged in
          console.log('User not logged in:', error);
          setUser(null);
        })
        .finally(() => {
          // Mark that we're done checking (prevents redirect loops on page refresh)
          setReady(true);
        });
    }
  }, [user]);

  // Make user state available to all components
  return (
    <UserContext.Provider value={{ user, setUser, ready }}>
      {children}
    </UserContext.Provider>
  );
}


