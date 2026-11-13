import Image from "next/image";
import { PackageSearch, ShoppingBag, Sparkles } from "lucide-react";
import { SignInForm } from "@/components/sign-in-form";

export const metadata = { title: "Sign in", robots: { index: false } };

export default function SignIn() {
  return (
    <div className="container mt-10 mb-5 grid grid-cols-2 overflow-hidden rounded-[40px] border-[1.5px] border-[#e6eaf0] bg-white shadow-lift max-[860px]:mt-5 max-[860px]:grid-cols-1 max-[860px]:rounded-[28px]">
      <aside
        className="relative flex flex-col justify-center gap-[18px] overflow-hidden bg-[linear-gradient(135deg,#0a234b,#0c2d62)] px-12 py-14 text-white max-[860px]:px-6 max-[860px]:py-7"
        aria-hidden="true"
      >
        <span className="absolute -top-20 -right-20 size-[260px] animate-halo rounded-full bg-[radial-gradient(circle,#ff6b1a99,transparent_70%)] blur-[2px]" />
        <span className="absolute -bottom-[70px] -left-[70px] size-[220px] animate-[halo_6s_ease-in-out_infinite_alternate] rounded-full bg-[radial-gradient(circle,#0758c9aa,transparent_70%)] blur-[2px]" />
        <Image
          src="/assets/logo-mark.png"
          alt=""
          width={84}
          height={84}
          className="relative rounded-[20px] bg-white p-1.5"
        />
        <h2 className="relative text-[length:clamp(26px,3vw,38px)] leading-[1.12] font-bold tracking-[-0.03em]">
          Welcome back to DoorKart.
        </h2>
        <ul className="relative mt-2 grid gap-3.5 text-[#d3def0] max-[860px]:hidden [&_li]:flex [&_li]:items-center [&_li]:gap-3 [&_svg]:text-[#ffb473]">
          <li>
            <ShoppingBag size={20} /> Pick up where you left off
          </li>
          <li>
            <PackageSearch size={20} /> Keep an eye on your orders
          </li>
          <li>
            <Sparkles size={20} /> Discover something new
          </li>
        </ul>
      </aside>
      <section
        className="self-center px-[52px] py-14 max-[860px]:px-[22px] max-[860px]:pt-[30px] max-[860px]:pb-[34px]"
        aria-labelledby="si-title"
      >
        <h1 id="si-title" className="mb-1.5 text-[34px] font-bold tracking-[-0.03em]">
          Sign in
        </h1>
        <p className="mb-[26px] text-sub">Enter your details to continue.</p>
        <SignInForm />
      </section>
    </div>
  );
}
