"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { INITIAL_ELECTION_2027 } from "@/lib/election2027";
import type { Election2027Data } from "@/types/election";

interface Election2027ContextValue {
  data: Election2027Data;
  setData: (next: Election2027Data) => void;
  refresh: () => Promise<void>;
}

const Election2027Context = createContext<Election2027ContextValue>({
  data: INITIAL_ELECTION_2027,
  setData: () => {},
  refresh: async () => {},
});

export function Election2027Provider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Election2027Data>(INITIAL_ELECTION_2027);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/election2027", { cache: "no-store" });
      if (res.ok) {
        const fresh = (await res.json()) as Election2027Data;
        setData(fresh);
      }
    } catch {
      // Fall back to static initial data if offline/static build
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <Election2027Context.Provider value={{ data, setData, refresh }}>
      {children}
    </Election2027Context.Provider>
  );
}

export function useElection2027() {
  return useContext(Election2027Context);
}
