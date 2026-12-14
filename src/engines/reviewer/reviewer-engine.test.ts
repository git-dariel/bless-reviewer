import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { questionSchema } from "@/domain/schemas";
import {
  determineDocumentType,
  parseExamination,
  parseStandardizedReviewer,
  transformReviewerQuestions,
  validateReviewer,
} from "@/engines/reviewer";

describe("document classification and extraction", () => {
  it("maps a separate answer key without treating it as questions", () => {
    const text = `Multiple Choice\n1. What service assigns addresses?\nA. DNS\nB. DHCP\nC. HTTP\nD. ARP\n2. What resolves names?\nA. DNS\nB. DHCP\nC. TCP\nD. UDP\nAnswer Key\n1. B, 2. A`;
    expect(determineDocumentType(text).classification).toBe("examination_with_answer_key");
    const parsed = parseExamination(text);
    expect(parsed.questions).toHaveLength(2);
    expect(parsed.questions.map((question) => question.answers[0])).toEqual(["B", "A"]);
  });

  it("never guesses a missing answer", () => {
    const parsed = parseExamination(
      "1. A question without an answer?\nA. One\nB. Two\nC. Three\nD. Four",
    );
    expect(parsed.questions[0].status).toBe("missing_answer");
    expect(parsed.questions[0].answers).toEqual([]);
  });

  const referenceTextPath = process.env.STS_REFERENCE_TEXT_PATH;
  it.skipIf(!referenceTextPath)("extracts the supplied 50-point reference examination", () => {
    const parsed = parseExamination(readFileSync(referenceTextPath!, "utf8"));
    expect(parsed.questions).toHaveLength(34);
    expect(parsed.questions.filter((question) => question.type === "mcq")).toHaveLength(30);
    expect(parsed.questions.flatMap((question) => question.options)).toHaveLength(120);
    expect(parsed.questions.filter((question) => question.type === "essay")).toHaveLength(4);
    expect(parsed.questions.reduce((sum, question) => sum + question.points, 0)).toBe(50);
    expect(
      parsed.questions
        .filter((question) => question.type === "mcq")
        .every((question) => question.answers.length === 1),
    ).toBe(true);
    expect(
      parsed.questions
        .filter((question) => question.type === "essay")
        .every((question) => question.suggestedAnswer && question.rubric),
    ).toBe(true);
  });

  const referencePdfPath = process.env.STS_REFERENCE_PDF_PATH;
  it.skipIf(!referencePdfPath)(
    "restores structure from the browser's legacy flattened embedded PDF text",
    async () => {
      const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
      const source = readFileSync(referencePdfPath!);
      const loadingTask = pdfjs.getDocument({ data: new Uint8Array(source) });
      const pdf = await loadingTask.promise;
      const pages: string[] = [];
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();
        pages.push(
          content.items
            .map((item) => ("str" in item ? item.str : ""))
            .join(" ")
            .trim(),
        );
      }
      const flattened = pages.join("\n\n");
      expect(determineDocumentType(flattened).classification).toBe("examination_with_answer_key");
      const parsed = parseExamination(flattened);
      expect(parsed.questions).toHaveLength(34);
      expect(parsed.questions.filter((question) => question.type === "mcq")).toHaveLength(30);
      expect(parsed.questions.flatMap((question) => question.options)).toHaveLength(120);
      expect(parsed.questions.reduce((sum, question) => sum + question.points, 0)).toBe(50);
      const applicationQuestions = transformReviewerQuestions({
        records: parsed.questions,
        reviewerId: "reference-reviewer",
        documentName: "reference.pdf",
      });
      expect(applicationQuestions).toHaveLength(34);
      expect(
        applicationQuestions.every((question) => questionSchema.safeParse(question).success),
      ).toBe(true);
      await loadingTask.destroy();
    },
  );
});

describe("Study Bloom Reviewer Format v1", () => {
  it("parses complete standardized blocks and rejects template guides", () => {
    const parsed = parseStandardizedReviewer(
      `STUDY_BLOOM_REVIEWER: 1\nTITLE: Networks\nSUBJECT: ICT\nLANGUAGE: English\nTOTAL_QUESTIONS: 1\nTOTAL_POINTS: 1\nBEGIN_QUESTION\nID: Q001\nTYPE: TRUE_FALSE\nPOINTS: 1\nQUESTION: DNS resolves names.\nANSWER: TRUE\nSOURCE: Notes, DNS\nEND_QUESTION\nEND_REVIEWER`,
    );
    expect(parsed.errors).toEqual([]);
    expect(parsed.questions[0].status).toBe("structurally_validated");
    expect(parseStandardizedReviewer("STUDY_BLOOM_TEMPLATE_GUIDE: 1").errors[0]).toMatch(
      /cannot be imported/i,
    );
  });

  it("reports unsupported versions and count conflicts", () => {
    const parsed = parseStandardizedReviewer(
      "STUDY_BLOOM_REVIEWER: 2\nTOTAL_QUESTIONS: 3\nTOTAL_POINTS: 3\nEND_REVIEWER",
    );
    expect(parsed.errors.join(" ")).toMatch(/unsupported/i);
    expect(parsed.errors.join(" ")).toMatch(/parsed 0/i);
  });

  it("preserves distinct symbolic C++ operators and detects genuine duplicate options", () => {
    const symbolic = parseStandardizedReviewer(
      `BLESS_REVIEWER: 1
TITLE: C++ Operators
SUBJECT: Computer Science
LANGUAGE: English
TOTAL_QUESTIONS: 2
TOTAL_POINTS: 2
BEGIN_QUESTION
ID: Q11
TYPE: MULTIPLE_CHOICE
POINTS: 1
QUESTION: Which operator accesses an identifier within a namespace, as in std::cout?
OPTION_A: ::
OPTION_B: <<
OPTION_C: %
OPTION_D: =
ANSWER: A
END_QUESTION
BEGIN_QUESTION
ID: Q12
TYPE: MULTIPLE_CHOICE
POINTS: 1
QUESTION: Duplicate prose option test
OPTION_A: Dynamic Host Configuration Protocol
OPTION_B: dynamic host configuration protocol.
OPTION_C: Domain Name System
OPTION_D: Address Resolution Protocol
ANSWER: C
END_QUESTION
END_REVIEWER`,
    );
    const validated = validateReviewer(symbolic);
    expect(validated.questions[0].status).toBe("structurally_validated");
    expect(validated.questions[0].warnings).toEqual([]);
    expect(validated.questions[0].blockingErrors).toEqual([]);
    expect(validated.questions[1].warnings).toContain("Answer options must be unique.");
  });

  it("synthesizes True/False options for standardized TRUE_FALSE questions and transforms cleanly", () => {
    const parsed = parseStandardizedReviewer(
      `BLESS_REVIEWER: 1
TITLE: C++ Basics
SUBJECT: Computer Science
LANGUAGE: English
TOTAL_QUESTIONS: 1
TOTAL_POINTS: 1
BEGIN_QUESTION
ID: Q002
TYPE: TRUE_FALSE
POINTS: 1
QUESTION: C++ is a compiled language.
ANSWER: TRUE
END_QUESTION
END_REVIEWER`,
    );
    const validated = validateReviewer(parsed);
    expect(validated.questions[0].status).toBe("structurally_validated");
    expect(validated.questions[0].options).toEqual([
      { id: "TRUE", text: "True" },
      { id: "FALSE", text: "False" },
    ]);
    const appQuestions = transformReviewerQuestions({
      records: validated.questions,
      reviewerId: "rev-tf",
      documentName: "cpp.pdf",
    });
    expect(appQuestions[0].type).toBe("true_false");
    expect("options" in appQuestions[0] && appQuestions[0].options).toHaveLength(2);
  });
});
