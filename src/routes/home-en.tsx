import { homeLinks, homeMeta, HomePage } from "../components/home/HomePage";

export const links = homeLinks;
export const meta = () => homeMeta("en");

export default function HomeEn() {
  return <HomePage language="en" />;
}
