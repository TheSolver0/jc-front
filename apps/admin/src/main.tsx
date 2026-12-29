import { createRoot } from "react-dom/client";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { campaign } from "@jc/api-client";
import { Division } from "@jc/ui";
import "@jc/design-tokens/tokens.css";
import "./style.css";
const client = new QueryClient();
function Monitor() {
  const q = useQuery({
    queryKey: ["operation-cesar"],
    queryFn: ({ signal }) =>
      campaign(
        import.meta.env.VITE_API_BASE_URL || "http://localhost:3100/api/v1",
        "operation-cesar",
        signal,
      ),
    retry: false,
  });
  return (
    <>
      <Division />
      <h1>Supervision</h1>
      <section aria-live="polite">
        <small>CATALOGUE / LECTURE SEULE</small>
        {q.isError ? (
          <p role="alert">Vérification impossible · {q.error.message}</p>
        ) : q.data ? (
          <>
            <h2>{q.data.title}</h2>
            <p>
              {q.data.missionCount} missions · {q.data.id}
            </p>
          </>
        ) : (
          <p>Connexion…</p>
        )}
        <button disabled={q.isFetching} onClick={() => q.refetch()}>
          Actualiser
        </button>
      </section>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={client}>
    <Monitor />
  </QueryClientProvider>,
);
