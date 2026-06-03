import { analyzeSEO } from "./lib/seo-analyzer.ts";

async function runTest() {

  const result = await analyzeSEO(
    "https://pdfguru.com/"
  );

  console.log(
    JSON.stringify(result, null, 2)
  );

}

runTest();