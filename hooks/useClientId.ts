"use client";

import { useState, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";

const STORAGE_KEY = "lianyu_client_id";

function getOrCreateClientId(): string {
  if (typeof window === "undefined") return "";
  let clientId = localStorage.getItem(STORAGE_KEY);
  if (!clientId) {
    clientId = uuidv4();
    localStorage.setItem(STORAGE_KEY, clientId);
  }
  return clientId;
}

export function useClientId(): string {
  const [clientId, setClientId] = useState("");

  useEffect(() => {
    setClientId(getOrCreateClientId());
  }, []);

  return clientId;
}

export function getClientIdSync(): string {
  return getOrCreateClientId();
}
