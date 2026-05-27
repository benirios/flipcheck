import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "HypeChecker — Clothing Condition Grader",
  description:
    "Grade thrift clothing and shoes in seconds. AI-powered condition grading with real price suggestions.",
};

const clerkAppearance = {
  variables: {
    colorPrimary: "#e53935",
    colorBackground: "#111111",
    colorText: "#f0f0f0",
    colorTextSecondary: "#c0c0c0",
    colorInputBackground: "#0d0d0d",
    colorInputText: "#f5f5f5",
    colorDanger: "#e53935",
    colorSuccess: "#22c55e",
    colorNeutral: "#888888",
    borderRadius: "0.5rem",
    fontFamily: "inherit",
    fontSize: "14px",
    spacingUnit: "16px",
  },
  elements: {
    card: {
      border: "1px solid #1f1f1f",
      boxShadow: "none",
      backgroundColor: "#111111",
    },
    formButtonPrimary: {
      backgroundColor: "#e53935",
      fontWeight: "600",
      letterSpacing: "0.02em",
      boxShadow: "none",
    },
    socialButtonsBlockButton: {
      border: "1px solid #1f1f1f",
      backgroundColor: "#0d0d0d",
      boxShadow: "none",
    },
    socialButtonsBlockButtonText: {
      color: "#888888",
      fontWeight: "500",
    },
    dividerLine: {
      backgroundColor: "#1f1f1f",
    },
    dividerText: {
      color: "#333333",
    },
    formFieldInput: {
      border: "1px solid #1f1f1f",
      backgroundColor: "#0d0d0d",
      boxShadow: "none",
    },
    formFieldLabel: {
      color: "#555555",
      fontSize: "11px",
      fontWeight: "600",
      letterSpacing: "0.06em",
      textTransform: "uppercase" as const,
    },
    footerActionLink: {
      color: "#e53935",
      fontWeight: "600",
    },
    footerActionText: {
      color: "#444444",
    },
    userButtonAvatarBox: {
      background: "#1a1a1a",
      filter: "grayscale(1)",
    },
    userButtonAvatarImage: {
      filter: "grayscale(1)",
    },
    userButtonPopoverCard: {
      border: "1px solid #1f1f1f",
      boxShadow: "0 25px 50px rgba(0,0,0,0.7)",
      backgroundColor: "#111111",
    },
    userButtonPopoverActionButton: {
      color: "#f5f5f5",
    },
    userButtonPopoverActionButtonIcon: {
      color: "#555555",
    },
    userButtonPopoverFooter: {
      borderTop: "1px solid #1f1f1f",
    },
    navbar: {
      borderRight: "1px solid #1f1f1f",
      backgroundColor: "#0d0d0d",
    },
    navbarButton: {
      color: "#888888",
    },
    scrollBox: {
      backgroundColor: "#111111",
    },
    pageScrollBox: {
      backgroundColor: "#111111",
    },
    profileSectionTitleText: {
      color: "#f5f5f5",
      fontWeight: "600",
    },
    profileSectionPrimaryButton: {
      color: "#e53935",
      fontWeight: "600",
    },
    accordionTriggerButton: {
      color: "#f5f5f5",
    },
    badge: {
      backgroundColor: "#0d0d0d",
      border: "1px solid #1f1f1f",
      color: "#888888",
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider appearance={clerkAppearance} afterSignOutUrl="/">
      <html lang="en" className={`${inter.variable} h-full antialiased`}>
        <body id="hc" className="min-h-full flex flex-col bg-[#080808] text-[#f5f5f5] font-sans">
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
