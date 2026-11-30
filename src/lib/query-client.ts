import { QueryCache, QueryClient, isServer } from "@tanstack/react-query";

import { toast } from "@/components/ui/toast";
import { getApiErrorMessage } from "@/lib/api/client";

function makeQueryClient() {
  return new QueryClient({
    // 데이터를 불러오지 못하면 토스트로 알린다. 화면에서 직접 에러를 보여주는 쿼리는 meta.errorToast: false로 끈다.
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (isServer || query.meta?.errorToast === false) return;
        toast(getApiErrorMessage(error, "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요."));
      },
    }),
    defaultOptions: {
      queries: {
        // SSR 직후 클라이언트에서 바로 refetch 되지 않도록 staleTime을 0보다 크게 둔다.
        staleTime: 60 * 1000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

export function getQueryClient() {
  // 서버: 요청마다 새 QueryClient (사용자 간 캐시 공유 방지)
  if (isServer) return makeQueryClient();
  // 브라우저: 싱글턴 유지 (Suspense로 인한 재생성 방지)
  if (!browserQueryClient) browserQueryClient = makeQueryClient();
  return browserQueryClient;
}
