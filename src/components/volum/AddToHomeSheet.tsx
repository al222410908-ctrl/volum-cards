import { MoreVertical, PlusSquare, Share } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";

const STEPS = [
  {
    icon: Share,
    title: "En iPhone (Safari)",
    body: "Pulsa el botón Compartir en la barra inferior y elige “Añadir a pantalla de inicio”.",
  },
  {
    icon: MoreVertical,
    title: "En Android (Chrome)",
    body: "Pulsa el menú ⋮ arriba a la derecha y selecciona “Instalar aplicación” o “Añadir a pantalla principal”.",
  },
  {
    icon: PlusSquare,
    title: "Listo en 1 toque",
    body: "Tu tarjeta Volum Stamply abrirá a pantalla completa sin ocupar espacio ni descargar apps.",
  },
];

export function AddToHomeSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
      <DrawerContent className="mx-auto max-w-md border-hairline bg-graphite">
        <DrawerHeader className="text-left">
          <span className="label-mono">iPhone & Android · sin App Store</span>
          <DrawerTitle className="display text-3xl">Guarda tu tarjeta en inicio</DrawerTitle>
          <DrawerDescription>
            Queda en tu pantalla principal como una app instantánea.
          </DrawerDescription>
        </DrawerHeader>
        <ol className="grid gap-2 px-4">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className="flex items-start gap-4 rounded-xl border border-hairline bg-obsidian p-4 rim"
            >
              <span className="num pt-0.5 text-sm text-muted-foreground">0{i + 1}</span>
              <div className="flex-1">
                <div className="font-semibold">{s.title}</div>
                <p className="mt-0.5 text-sm text-muted-foreground">{s.body}</p>
              </div>
              <span className="grid size-10 place-items-center rounded-lg bg-plate text-plate-foreground">
                <s.icon className="size-5" />
              </span>
            </li>
          ))}
        </ol>
        <DrawerFooter>
          <DrawerClose asChild>
            <Button variant="plate" size="lg">
              Entendido
            </Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
