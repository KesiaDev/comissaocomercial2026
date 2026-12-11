import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FATIAS, type Roda } from "@/lib/comissoes";
import { girarRoleta } from "@/lib/fecho.functions";

const CORES = ["var(--primary)", "var(--pink)", "var(--sun)", "var(--teal)", "var(--coral)"];

function fatiaPath(i: number, n: number) {
  const a0 = (i / n) * 2 * Math.PI - Math.PI / 2;
  const a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2;
  const p = (a: number) => `${100 + 96 * Math.cos(a)} ${100 + 96 * Math.sin(a)}`;
  return `M100 100 L${p(a0)} A96 96 0 0 1 ${p(a1)} Z`;
}

export function Roleta({
  mes,
  roda,
  disponiveis,
  onFim,
}: {
  mes: string;
  roda: Roda;
  disponiveis: number;
  onFim: () => void;
}) {
  const fatias = FATIAS[roda];
  const n = fatias.length;
  const girar = useServerFn(girarRoleta);
  const [angulo, setAngulo] = useState(0);
  const [aRodar, setARodar] = useState(false);
  const [premio, setPremio] = useState<number | null>(null);
  const pendente = useRef<number | null>(null);

  const terminar = () => {
    if (pendente.current == null) return;
    setPremio(pendente.current);
    pendente.current = null;
    setARodar(false);
    onFim();
  };

  const pedido = useMutation({
    mutationFn: () => girar({ data: { mes, roda } }),
    onSuccess: (r) => {
      pendente.current = r.valor;
      const alvo = 360 - (r.fatia + 0.5) * (360 / n);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setAngulo(alvo);
        terminar();
        return;
      }
      setARodar(true);
      setPremio(null);
      setAngulo((a) => a - (a % 360) + 360 * 6 + alvo);
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="cartao flex flex-col items-center gap-4 text-center">
      <div>
        <h3 className="text-lg font-bold">Roda {roda}</h3>
        <p className="text-sm text-muted-foreground">
          {roda === "X" ? "Vendas abaixo de €1.000" : "Vendas a partir de €1.000"} · {disponiveis}{" "}
          {disponiveis === 1 ? "giro por fazer" : "giros por fazer"}
        </p>
      </div>
      <div className="relative">
        <div aria-hidden className="absolute -top-1 left-1/2 z-10 size-0 -translate-x-1/2 border-x-[10px] border-t-[18px] border-x-transparent border-t-foreground" />
        <svg
          viewBox="0 0 200 200"
          role="img"
          aria-label={`Roleta ${roda} com prémios de ${[...new Set(fatias)].sort((a, b) => a - b).join(", ")} euros`}
          className="size-56 drop-shadow-lg"
          style={{
            transform: `rotate(${angulo}deg)`,
            transition: aRodar ? "transform 4.5s cubic-bezier(0.15, 0.85, 0.2, 1)" : "none",
          }}
          onTransitionEnd={terminar}
        >
          {fatias.map((valor, i) => {
            const meio = ((i + 0.5) / n) * 360;
            return (
              <g key={i}>
                <path d={fatiaPath(i, n)} fill={CORES[i % CORES.length]} stroke="var(--card)" strokeWidth="2" />
                <text
                  x="100"
                  y="34"
                  textAnchor="middle"
                  transform={`rotate(${meio} 100 100)`}
                  className="font-display text-[15px] font-extrabold"
                  fill={i % CORES.length === 2 ? "var(--sun-foreground)" : "var(--primary-foreground)"}
                >
                  €{valor}
                </text>
              </g>
            );
          })}
          <circle cx="100" cy="100" r="14" fill="var(--card)" />
        </svg>
      </div>
      <p aria-live="polite" className="min-h-6 font-display text-xl font-extrabold text-primary">
        {premio != null && `Ganhaste €${premio}!`}
      </p>
      <Button
        size="lg"
        className="bg-hero h-12 rounded-full px-8 text-base font-bold shadow-pop transition-transform hover:scale-105"
        disabled={disponiveis < 1 || aRodar || pedido.isPending}
        onClick={() => pedido.mutate()}
      >
        {aRodar ? "A rodar…" : "Girar a roleta"}
      </Button>
    </div>
  );
}
