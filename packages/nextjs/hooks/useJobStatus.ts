"use client";
import { useEffect, useRef, useState } from "react";
import type { ResearchJob, SSEEvent } from "~~/types";

export function useJobStatus(jobId: string | null) {
  const [job, setJob] = useState<Partial<ResearchJob> | null>(null);
  const [result, setResult] = useState<ResearchJob["result"]>(undefined);
  const [error, setError] = useState<string | null>(null);
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (!jobId) return;

    const es = new EventSource(`/api/jobs/${jobId}/stream`);
    esRef.current = es;

    es.onmessage = e => {
      try {
        const event = JSON.parse(e.data) as any;

        // Handle both full job state and event types
        if (event.type === "job_update") {
          setJob(prev => ({ ...prev, ...event.data }));
        } else if (event.type === "result_ready") {
          setResult(event.data);
          es.close();
        } else if (event.type === "error") {
          setError(event.data.message);
          es.close();
        } else if (event.id) {
          // Initial full state
          setJob(event);
        }
      } catch (err) {
        console.error("SSE Parse Error:", err);
      }
    };

    es.onerror = () => {
      console.error("SSE Connection Error");
      // Don't set error immediately, maybe it's just a transient issue or close
    };

    return () => {
      es.close();
      esRef.current = null;
    };
  }, [jobId]);

  return { job, result, error };
}
