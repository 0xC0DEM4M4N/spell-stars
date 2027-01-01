import { Link } from "react-router-dom";
import { InfoPage, TeaserLink } from "@/components/InfoPage";
import { CardGrid, Section } from "@/components/InfoBlocks";
import { EDUCATOR_NOTES } from "@/content/siteContent";
import { HANDOFF_TITLE, HANDOFF_COPY } from "@/content/journeys";

export default function ForEducators() {
  return (
    <InfoPage
      path="/for-educators"
      title="For educators and parents"
      description="How Startling Spelling fits a school spelling programme: National Curriculum word lists, suggested weekly checks, pacing, differentiation, an offline routine, and worksheets you can make from any spelling rule or word list."
      eyebrow="For educators & parents"
      heading="Built the way you'd sequence it yourself."
      intro="Word lists follow the statutory spelling lists and phonics framework, ordered so each week builds on the one before. Here's how to use them in class or at home."
    >
      {({ totalYears }) => (
        <>
          <Section
            id="make-sheets"
            testId="make-sheets-section"
            eyebrow="For your class"
            title="Make your own spelling sheets"
            intro="Pick a spelling rule or paste your words. Print word searches, crosswords and games, with up to six different versions and the answers included."
            className="pt-10"
          >
            <div className="mt-8 grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <div>
                <ol className="list-decimal space-y-3 pl-5 type-body text-base text-foreground/80 marker:font-bold marker:text-primary">
                  <li><strong className="text-foreground">Choose your words</strong> by spelling rule and year, or paste this week's list.</li>
                  <li><strong className="text-foreground">Press Make sheets</strong> and tick the puzzles and games you want.</li>
                  <li><strong className="text-foreground">Choose how many versions</strong> and print. Answers come out together at the end.</li>
                </ol>
                <Link
                  to="/make"
                  className="mt-7 inline-flex min-h-11 items-center rounded-full bg-primary px-6 py-2.5 text-base font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  data-testid="educators-make-sheets"
                >
                  Make sheets
                </Link>
              </div>
              <img
                src="/images/sample-sheets.webp"
                width="1200"
                height="860"
                loading="lazy"
                alt="Three printed sheets made from one spelling list: a word search, a crossword and a sheet for matching words to their meanings."
                className="h-auto w-full"
              />
            </div>
          </Section>

          <Section
            id="for-educators"
            testId="for-educators-section"
            eyebrow="In the classroom and at home"
            art="calendar"
            title="Curriculum-led, at your pace."
            intro={`Every one of the ${totalYears ?? "seven"} year lists follows its own statutory or phonics sequence — Letters and Sounds graphemes for Reception, then the National Curriculum's English Appendix 1 word lists from Year 1 onward — ordered so each week builds on the rule or pattern before it, term by term across the school year.`}
            className="py-10"
          >
            <CardGrid items={EDUCATOR_NOTES} cols={3} />
          </Section>

          <Section
            id="offline-routine"
            testId="offline-routine-section"
            eyebrow="Beyond the screen"
            art="pencil"
            title={HANDOFF_TITLE}
            intro={HANDOFF_COPY}
          >
            <div className="mt-8 max-w-md">
              <TeaserLink to="/offline-journey" label="The offline journey" blurb="Five steps, spread across the week: word search, practice game, printed sheet, look-cover-write-check and a verbal test." />
            </div>
          </Section>
        </>
      )}
    </InfoPage>
  );
}
