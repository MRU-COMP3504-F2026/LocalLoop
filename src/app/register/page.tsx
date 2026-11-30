import AccountChoices from "@/components/accountChoices";

export default function RegisterPage() {
  return (
    <AccountChoices
      eyebrow="join in"
      title="create an account"
      description="Choose the kind of account you need."
      choices={[
        { href: "/register/business", label: "Create Business Account", detail: "Put your shop on the map" },
        { href: "/register/customer", label: "Create Shopper Account", detail: "Follow businesses nearby" },
      ]}
    />
  );
}
