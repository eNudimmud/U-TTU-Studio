import { permanentRedirect } from "next/navigation";

// The engine notes left the Guide: Tools is the one catalogue (Tools v2). The Guide keeps « How to read a sheet ».
export default function Page() {
  permanentRedirect("/studio#outils/tous");
}
