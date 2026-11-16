import { defineWorkflow } from "../../../lib/workflow-import/schema.ts";

export const manifest = defineWorkflow({
  "schema": 1,
  "thumbnail": "/workflows/placeholder.svg",
  "thumbnailPlaceholder": true,
  "localCpu": [],
  "customNodes": [],
  "placement": {
    "surface": "quick"
  },
  "billing": "partner",
  "rank": 13,
  "id": "tripo-sheet-3d",
  "template": "templates_mjm_image_to_3d",
  "group": "gaming",
  "partnerNodes": [
    "GeminiNanoBanana2",
    "TripoImageToModelNode"
  ],
  "model": "Tripo + Nano Banana 2, with views",
  "output": "mesh",
  "title": {
    "en": "Picture to mesh, with views",
    "fr": "Image vers un mesh, avec des vues",
    "de": "Bild zum Mesh, mit Ansichten",
    "es": "Imagen a modelo, con vistas"
  },
  "line": {
    "en": "Side, back and a clean cutout are made first, then the mesh. Those three pictures are in the estimate.",
    "fr": "Profil, dos et un détourage sont faits d'abord, puis le mesh. Ces trois images sont dans l'estimation.",
    "de": "Seite, hinten und ein Freisteller entstehen zuerst, dann das Mesh. Diese drei Bilder stecken in der Schätzung.",
    "es": "Primero se hacen perfil, espalda y un recorte, luego el modelo. Esas tres imágenes están en la estimación."
  },
  "inputs": [
    {
      "kind": "file",
      "key": "picture",
      "media": "image",
      "required": true,
      "label": {
        "en": "Picture",
        "fr": "Image",
        "de": "Bild",
        "es": "Imagen"
      }
    }
  ],
  "price": {
    "source": "estimate_credits",
    "unit": "run",
    "credits": 162
  },
  "slots": [
    {
      "key": "picture",
      "node": "1",
      "input": "image"
    }
  ]
});
