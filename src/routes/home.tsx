import { homeLinks, homeMeta, HomePage } from "../components/home/HomePage";

export const links = homeLinks;
export const meta = () => homeMeta("tr");

export default function Home() {
  return <HomePage language="tr" />;
}
