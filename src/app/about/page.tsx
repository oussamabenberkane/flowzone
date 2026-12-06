import Image from "next/image";
import Link from "next/link";

export const metadata = { title: "About FlowZone" };

export default function AboutPage() {
  return (
    <main className="fz-about">
      <Image src="/icon.svg" width={64} height={64} alt="" />
      <h1>About FlowZone</h1>
      <p>
        FlowZone is a calm place to plan your day when ADHD or difficulty focusing makes a long list
        feel overwhelming.
      </p>
      <p>
        Capture a thought while it’s fresh, choose one small task, and come back when you’re ready.
        If your plans change, the next step can change too.
      </p>
      <section>
        <h2>The team</h2>
        <p>Developed by Oussama Benberkane and Samy Barrache</p>
        <address>
          <a href="mailto:oussamabenberkane.pro@gmail.com">oussamabenberkane.pro@gmail.com</a>
          <br />
          <a href="mailto:samxbareche@gmail.com">samxbareche@gmail.com</a>
        </address>
      </section>
      <Link href="/">Return to FlowZone</Link>
    </main>
  );
}
