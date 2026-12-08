"use client";

import { useEffect, useState } from "react";
import { LOGIN_EMAIL_STORAGE_KEY } from "@/app/_lib/login";

/** The address the link was sent to, kept by the login form in sessionStorage instead of the URL. */
const SentEmailAddress = () => {
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    setEmail(sessionStorage.getItem(LOGIN_EMAIL_STORAGE_KEY));
  }, []);

  return email ? (
    <>
      para <strong className="text-foreground">{email}</strong>
    </>
  ) : (
    <>para o seu e-mail</>
  );
};

export default SentEmailAddress;
