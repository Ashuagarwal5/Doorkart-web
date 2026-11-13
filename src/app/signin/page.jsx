import { PackageSearch, ShoppingBag, Sparkles } from "lucide-react";
import { SignInForm } from "@/components/sign-in-form";
import { Brand } from "@/components/brand";

export const metadata = { title: "Sign in", robots: { index: false } };

export default function SignIn() {
  return (
    <div className="container mt-8 mb-5 grid grid-cols-2 overflow-hidden rounded-[2rem] border border-line bg-white shadow-soft max-[860px]:grid-cols-1">
      <aside className="flex flex-col justify-center gap-6 bg-navy px-12 py-14 text-white max-[860px]:px-6 max-[860px]:py-8">
        <span className="w-fit rounded-2xl bg-white p-2.5">
          <Brand size={104} />
        </span>
        <p className="editorial text-[clamp(1.75rem,3vw,2.5rem)]">
          Welcome back to <em className="text-orange">Doorkart.</em>
        </p>
        <ul className="grid gap-3.5 text-white/80 max-[860px]:hidden [&_li]:flex [&_li]:items-center [&_li]:gap-3 [&_svg]:text-orange">
          <li><ShoppingBag size={20} /> Pick up where you left off</li>
          <li><PackageSearch size={20} /> Keep an eye on your orders</li>
          <li><Sparkles size={20} /> Discover something new</li>
        </ul>
      </aside>
      <section className="self-center px-[52px] py-14 max-[860px]:px-6 max-[860px]:py-9" aria-labelledby="si-title">
        <h1 id="si-title" className="display mb-2 text-3xl text-navy">Sign in</h1>
        <p className="mb-7 text-sub">Enter your details to continue.</p>
        <SignInForm />
      </section>
    </div>
  );
}
