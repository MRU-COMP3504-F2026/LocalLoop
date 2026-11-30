import AccountChoices from "@/components/accountChoices";

export default function LoginPage() {
  return (
    <AccountChoices
      eyebrow="welcome back"
      title="sign in"
      description="Choose the kind of account you have."
      choices={[
        { href: "/login/business", label: "Business Account", detail: "Back to your shop" },
        { href: "/login/customer", label: "Shopper Account", detail: "Find businesses nearby" },
      ]}
    />
  );
}
