import { BASE_CSS } from "@/app/designTokens";

/* ========================================
   최애뺏기! - 바탕 규칙을 <head> 에 넣기
   layout 과, layout 대신 나오는 global-error 가 함께 쓴다.
======================================== */

export default function DesignTokens() {
  return <style dangerouslySetInnerHTML={{ __html: BASE_CSS }} />;
}
