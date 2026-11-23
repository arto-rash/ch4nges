import { redirect } from "next/navigation";

/** proxy.ts sends "/" on to the map or to sign-in; this is the fallback. */
export default function Home() {
  redirect("/home");
}
