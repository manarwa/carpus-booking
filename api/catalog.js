import { catalog } from "./_catalog.js";
export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json(catalog);
}
