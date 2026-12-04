import { useCallback, useEffect, useState } from "react";
import { getApiResponse } from "../services/api";

export default function useApi(path, params = {}) {
  const paramsKey = JSON.stringify(params);
  const [requestNumber, setRequestNumber] = useState(0);
  const [result, setResult] = useState({
    key: "",
    data: null,
    error: null,
    loading: false,
    message: "",
    status: "",
  });
  const requestKey = `${path}:${paramsKey}:${requestNumber}`;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getApiResponse(path, JSON.parse(paramsKey), controller.signal)
      .then((payload) => {
        if (!active) return;
        setResult({
          key: requestKey,
          data: payload.data,
          error: null,
          loading: false,
          message: payload.message || "",
          status: payload.status || "AVAILABLE",
        });
      })
      .catch((error) => {
        if (!active || error.name === "AbortError") return;
        setResult({
          key: requestKey,
          data: null,
          error:
            error.code === "API_UNAVAILABLE"
              ? "API_UNAVAILABLE"
              : error.message || "Unable to load data.",
          loading: false,
          message: "",
          status:
            error.code === "API_UNAVAILABLE" ? "DISCONNECTED" : "ERROR",
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [path, paramsKey, requestKey]);

  const retry = useCallback(() => {
    setRequestNumber((number) => number + 1);
  }, []);

  const current = result.key === requestKey;
  return {
    data: current ? result.data : null,
    error: current ? result.error : null,
    loading: !current || result.loading,
    message: current ? result.message : "",
    status: current ? result.status : "",
    retry,
  };
}
