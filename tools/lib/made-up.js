/* @family. — tools/lib/made-up.js THE CHECKS' MADE-UP DATA, SAID ONCE (one fact, one place): rows several checks build their book() or
   page from, so no check types them again. Never anybody's real data. */
'use strict';
/* a Docket's food pool: [name, group, styles] */
const FOOD = [['Eggs', 'Protein', 'breakfast'], ['Chicken', 'Protein', 'lunch'], ['Tofu', 'Protein', 'lunch'], ['Rice', 'Carbs', 'lunch'], ['Pasta', 'Carbs', 'lunch'], ['Oats', 'Carbs', 'breakfast'],
  ['Bread', 'Carbs', 'breakfast'], ['Broccoli', 'Veg', 'any'], ['Yoghurt', 'Dairy', 'breakfast'], ['Cheese', 'Dairy', 'lunch'], ['Apple', 'Fruit', 'lunch'], ['Banana', 'Fruit', 'breakfast'],
  ['Olive oil', 'Fats', 'any'], ['Water', 'Water', 'any']];
/* its exercise pool: [name, group] */
const EX = [['Push-ups', 'Push'], ['Rows', 'Pull'], ['Squats', 'Legs'], ['Plank', 'Core'], ['Dips', 'Push']];
/* the owner-shaped reading task: three plans in each of the day's three parts, and its title */
const READING_PLANS = ['bible-year', 'wisdom', 'fathers'];
const READING_TRACKS = ['00:00', '08:00', '16:00'].map(h => READING_PLANS.map(p => '9@' + h + '=' + p)).flat();
const READING_TITLE = 'Read 5 minutes: Bible, wisdom and Church Fathers';
/* an owner-shaped tool task's old title */
const INFO_TOOL = 'Tool: Info dump: lecture summariser, uni overview, outside-organisation info and notepad in one';
/* a made-up online room's address, a made-up papers site, and the SATs marks tab's header */
const MEET_URL = 'https://meet.google.com/abc-defg-hij', PAPERS_SITE = 'https://x.test/', SATS_HEAD = ['id', 'sum', 'parts', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6'];
module.exports = { MEET_URL, PAPERS_SITE, SATS_HEAD, INFO_TOOL, FOOD, EX, READING_PLANS, READING_TRACKS, READING_TITLE };
