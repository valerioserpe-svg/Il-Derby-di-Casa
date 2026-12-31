// Serie A 2026/27 v1. PDF pp. 1–2, OCR, ordine casa-trasferta.
// https://images.legaseriea.it/image/private/fl_attachment/prd/blpfycdm1ozusg4otblb.pdf
// SHA256 e313f7af5b8fe4317785433bc6b70d0b397be6f6d24450824931c76d59d59289
export const days = [
  "Atalanta-Sassuolo Bologna-Lazio Frosinone-Juventus Genoa-Napoli Inter-Monza Parma-Cagliari Roma-Fiorentina Torino-Milan Udinese-Como Venezia-Lecce", // G1
  "Atalanta-Bologna Cagliari-Inter Fiorentina-Frosinone Juventus-Parma Lazio-Genoa Lecce-Roma Milan-Venezia Monza-Udinese Napoli-Como Sassuolo-Torino", // G2
  "Bologna-Sassuolo Cagliari-Lecce Fiorentina-Torino Frosinone-Venezia Genoa-Como Inter-Napoli Juventus-Milan Parma-Monza Roma-Atalanta Udinese-Lazio", // G3
  "Atalanta-Cagliari Como-Parma Genoa-Frosinone Inter-Udinese Lazio-Milan Lecce-Monza Napoli-Bologna Sassuolo-Juventus Torino-Roma Venezia-Fiorentina", // G4
  "Bologna-Torino Fiorentina-Napoli Frosinone-Como Juventus-Atalanta Milan-Lecce Monza-Sassuolo Parma-Genoa Roma-Inter Udinese-Cagliari Venezia-Lazio", // G5
  "Atalanta-Venezia Cagliari-Juventus Como-Roma Genoa-Fiorentina Inter-Parma Lazio-Monza Lecce-Bologna Napoli-Frosinone Sassuolo-Milan Torino-Udinese", // G6
  "Bologna-Inter Fiorentina-Como Frosinone-Sassuolo Juventus-Lazio Milan-Atalanta Monza-Cagliari Parma-Torino Roma-Genoa Udinese-Lecce Venezia-Napoli", // G7
  "Atalanta-Frosinone Cagliari-Bologna Como-Sassuolo Genoa-Venezia Inter-Fiorentina Lazio-Parma Lecce-Juventus Napoli-Roma Torino-Monza Udinese-Milan", // G8
  "Fiorentina-Atalanta Frosinone-Lecce Genoa-Juventus Milan-Bologna Monza-Napoli Parma-Udinese Roma-Cagliari Sassuolo-Lazio Torino-Como Venezia-Inter", // G9
  "Atalanta-Parma Bologna-Monza Como-Venezia Frosinone-Torino Juventus-Napoli Lazio-Cagliari Lecce-Genoa Milan-Inter Sassuolo-Fiorentina Udinese-Roma", // G10
  "Cagliari-Frosinone Fiorentina-Juventus Genoa-Milan Inter-Como Monza-Atalanta Napoli-Lazio Parma-Bologna Roma-Sassuolo Torino-Lecce Venezia-Udinese", // G11
  "Atalanta-Inter Bologna-Udinese Como-Cagliari Juventus-Venezia Lazio-Lecce Milan-Frosinone Monza-Fiorentina Napoli-Torino Parma-Roma Sassuolo-Genoa", // G12
  "Cagliari-Milan Como-Juventus Frosinone-Parma Inter-Genoa Lecce-Atalanta Roma-Monza Sassuolo-Napoli Torino-Lazio Udinese-Fiorentina Venezia-Bologna", // G13
  "Bologna-Roma Fiorentina-Cagliari Frosinone-Inter Genoa-Torino Juventus-Udinese Lazio-Atalanta Milan-Parma Monza-Como Napoli-Lecce Venezia-Sassuolo", // G14
  "Atalanta-Genoa Cagliari-Venezia Como-Bologna Inter-Torino Juventus-Monza Lazio-Roma Lecce-Sassuolo Napoli-Milan Parma-Fiorentina Udinese-Frosinone", // G15
  "Atalanta-Napoli Fiorentina-Bologna Frosinone-Lazio Genoa-Udinese Lecce-Inter Milan-Como Roma-Juventus Sassuolo-Parma Torino-Cagliari Venezia-Monza", // G16
  "Bologna-Juventus Cagliari-Genoa Como-Lecce Fiorentina-Lazio Inter-Sassuolo Monza-Milan Parma-Napoli Roma-Frosinone Torino-Venezia Udinese-Atalanta", // G17
  "Atalanta-Como Frosinone-Bologna Genoa-Monza Juventus-Torino Lazio-Inter Lecce-Parma Milan-Fiorentina Napoli-Cagliari Sassuolo-Udinese Venezia-Roma", // G18
  "Bologna-Genoa Cagliari-Sassuolo Como-Lazio Fiorentina-Lecce Inter-Juventus Monza-Frosinone Parma-Venezia Roma-Milan Torino-Atalanta Udinese-Napoli", // G19
  "Atalanta-Roma Cagliari-Como Juventus-Genoa Lazio-Bologna Lecce-Udinese Milan-Torino Napoli-Fiorentina Parma-Inter Sassuolo-Monza Venezia-Frosinone", // G20
  "Bologna-Atalanta Como-Napoli Fiorentina-Sassuolo Frosinone-Milan Genoa-Parma Inter-Venezia Juventus-Cagliari Lecce-Torino Monza-Lazio Roma-Udinese", // G21
  "Atalanta-Fiorentina Cagliari-Parma Genoa-Lecce Lazio-Venezia Milan-Juventus Monza-Roma Napoli-Inter Sassuolo-Como Torino-Frosinone Udinese-Bologna", // G22
  "Atalanta-Lazio Bologna-Milan Como-Monza Fiorentina-Udinese Inter-Cagliari Juventus-Sassuolo Lecce-Napoli Parma-Frosinone Roma-Torino Venezia-Genoa", // G23
  "Bologna-Como Cagliari-Lazio Frosinone-Fiorentina Genoa-Atalanta Inter-Milan Monza-Lecce Napoli-Juventus Roma-Parma Torino-Sassuolo Udinese-Venezia", // G24
  "Atalanta-Monza Como-Torino Fiorentina-Inter Juventus-Bologna Lazio-Napoli Lecce-Frosinone Milan-Genoa Sassuolo-Roma Udinese-Parma Venezia-Cagliari", // G25
  "Bologna-Lecce Cagliari-Udinese Como-Milan Frosinone-Napoli Genoa-Lazio Inter-Atalanta Monza-Juventus Parma-Sassuolo Roma-Venezia Torino-Fiorentina", // G26
  "Atalanta-Torino Fiorentina-Venezia Juventus-Roma Lazio-Frosinone Lecce-Como Milan-Cagliari Monza-Genoa Napoli-Parma Sassuolo-Bologna Udinese-Inter", // G27
  "Bologna-Napoli Cagliari-Fiorentina Como-Udinese Frosinone-Monza Genoa-Roma Lazio-Juventus Milan-Sassuolo Parma-Lecce Torino-Inter Venezia-Atalanta", // G28
  "Atalanta-Milan Fiorentina-Genoa Inter-Frosinone Juventus-Como Monza-Bologna Napoli-Venezia Parma-Lazio Roma-Lecce Sassuolo-Cagliari Udinese-Torino", // G29
  "Cagliari-Napoli Como-Fiorentina Frosinone-Udinese Genoa-Inter Lecce-Lazio Milan-Monza Roma-Bologna Sassuolo-Atalanta Torino-Juventus Venezia-Parma", // G30
  "Bologna-Venezia Cagliari-Atalanta Fiorentina-Milan Frosinone-Genoa Inter-Roma Juventus-Lecce Lazio-Torino Napoli-Sassuolo Parma-Como Udinese-Monza", // G31
  "Atalanta-Udinese Bologna-Cagliari Como-Frosinone Fiorentina-Parma Milan-Napoli Monza-Inter Roma-Lazio Sassuolo-Lecce Torino-Genoa Venezia-Juventus", // G32
  "Cagliari-Monza Frosinone-Roma Genoa-Sassuolo Inter-Bologna Juventus-Fiorentina Lazio-Como Lecce-Milan Napoli-Udinese Parma-Atalanta Venezia-Torino", // G33
  "Atalanta-Juventus Bologna-Fiorentina Como-Inter Lecce-Cagliari Milan-Lazio Monza-Venezia Roma-Napoli Sassuolo-Frosinone Torino-Parma Udinese-Genoa", // G34
  "Fiorentina-Roma Frosinone-Atalanta Genoa-Cagliari Inter-Lecce Lazio-Sassuolo Napoli-Monza Parma-Milan Torino-Bologna Udinese-Juventus Venezia-Como", // G35
  "Bologna-Frosinone Cagliari-Torino Como-Atalanta Juventus-Inter Lazio-Udinese Lecce-Fiorentina Milan-Roma Monza-Parma Napoli-Genoa Sassuolo-Venezia", // G36
  "Atalanta-Lecce Fiorentina-Monza Frosinone-Cagliari Genoa-Bologna Inter-Lazio Parma-Juventus Roma-Como Torino-Napoli Udinese-Sassuolo Venezia-Milan", // G37
  "Bologna-Parma Cagliari-Roma Como-Genoa Juventus-Frosinone Lazio-Fiorentina Lecce-Venezia Milan-Udinese Monza-Torino Napoli-Atalanta Sassuolo-Inter", // G38
] as const;
