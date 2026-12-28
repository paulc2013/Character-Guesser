// The character list.
//
// Each title has: id, name, group (its section in the profile), editions (the same title in other
// sections, such as the books of a movie series, with an id for each), popularity (0 to 1, how likely a stranger is to know it),
// about (words that show a Wikipedia article is about this title), in (what Wikipedia puts in
// brackets after a character's name), and its characters, one per line:
//
//   Name | fame | another name to look up (optional) | other title ids that have them (optional)
//
// Fame: 1 = even people who never watched it know them, 2 = anyone who has seen some of it does,
//       3 = you need to know it well, 4 = deep cut for fans.

const TITLES = [
  // ---------------------------------------------------------------- Movies and books
  { id: 'hpm', name: 'Harry Potter', group: 'Movies', popularity: 0.9,
    about: /Harry Potter|Rowling/i, in: ['Harry Potter', 'character'], characters: `
    Harry Potter|1||hpb
    Hermione Granger|1||hpb
    Ron Weasley|1|Ronald Weasley|hpb
    Albus Dumbledore|1||hpb
    Voldemort|1|Tom Riddle|hpb
    Severus Snape|1||hpb
    Rubeus Hagrid|1||hpb
    Draco Malfoy|1||hpb
    Dobby|1||hpb
    Hedwig|2||hpb
    Sirius Black|2||hpb
    Minerva McGonagall|2||hpb
    Neville Longbottom|2||hpb
    Luna Lovegood|2||hpb
    Bellatrix Lestrange|2||hpb
    Dolores Umbridge|2||hpb
    Ginny Weasley|2|Ginevra Weasley|hpb
    Remus Lupin|2||hpb
    Lucius Malfoy|2||hpb
    Moaning Myrtle|2|Myrtle Warren|hpb
    Gilderoy Lockhart|3||hpb
    Alastor "Mad-Eye" Moody|3|Alastor Moody|hpb
    Nymphadora Tonks|3||hpb
    Cedric Diggory|3||hpb
    Cho Chang|3||hpb
    Sybill Trelawney|3||hpb
    Argus Filch|3||hpb
    Peter Pettigrew|3||hpb
    Filius Flitwick|3||hpb
    Buckbeak|3||hpb
    Fleur Delacour|3||hpb
    Viktor Krum|3||hpb
    Kreacher|3||hpb
    Horace Slughorn|3||hpb
    Griphook|4||hpb
    Pomona Sprout|4||hpb
    Cornelius Fudge|4||hpb
    Rita Skeeter|4||hpb
    Garrick Ollivander|4||hpb
    Seamus Finnigan|4||hpb` },
  { id: 'hpb', name: 'Harry Potter', group: 'Books', popularity: 0.75,
    about: /Harry Potter|Rowling/i, in: ['Harry Potter'], characters: `
    Peeves|3
    Winky|4
    Charlie Weasley|4|Charles Weasley
    Ludo Bagman|4|Ludovic Bagman
    Cuthbert Binns|4` },
  { id: 'mcu', name: 'Marvel movies (MCU)', group: 'Movies', popularity: 0.92,
    about: /Marvel|comic/i, in: ['Marvel Cinematic Universe', 'Marvel Comics', 'comics'], characters: `
    Iron Man|1
    Captain America|1
    Thor|1
    Hulk|1
    Spider-Man|1
    Black Widow|1
    Black Panther|1
    Thanos|1
    Groot|1
    Loki|1
    Doctor Strange|2
    Hawkeye|2
    Scarlet Witch|2
    Vision|2
    Rocket Raccoon|2
    Star-Lord|2
    Gamora|2
    Drax the Destroyer|2|Drax the Destroyer
    Ant-Man|2
    Nick Fury|2
    Captain Marvel|2
    Winter Soldier|2
    Falcon|2|Sam Wilson
    Nebula|3
    Mantis|3
    Ultron|3
    Killmonger|3
    Shuri|3
    Okoye|3
    Wong|3
    Valkyrie|3
    Hela|3
    Pepper Potts|3
    War Machine|3
    Phil Coulson|3
    Yondu|3|Yondu Udonta
    Happy Hogan|3
    Red Skull|3
    Korg|3
    The Grandmaster|4|Grandmaster
    Luis|4
    M'Baku|4
    Ned Leeds|4
    The Collector|4|Collector
    Heimdall|4
    Darcy Lewis|4` },
  { id: 'got', name: 'Game of Thrones', group: 'Television Shows', editions: { gotb: 'Books' }, popularity: 0.75,
    about: /Ice and Fire|Game of Thrones|George R/i, in: ['character', 'Game of Thrones', 'A Song of Ice and Fire'], characters: `
    Jon Snow|1
    Daenerys Targaryen|1
    Tyrion Lannister|1
    Cersei Lannister|2
    Arya Stark|2
    Joffrey Baratheon|2
    Sansa Stark|2
    Jaime Lannister|2
    Ned Stark|2|Eddard Stark
    Hodor|2
    The Night King|2|Night King
    Bran Stark|2
    The Hound|2|Sandor Clegane
    Brienne of Tarth|3
    Khal Drogo|3
    The Mountain|3|Gregor Clegane
    Melisandre|3
    Samwell Tarly|3
    Littlefinger|3|Petyr Baelish
    Varys|3
    Ygritte|3
    Theon Greyjoy|3
    Margaery Tyrell|3
    Catelyn Stark|3
    Robb Stark|3
    Ramsay Bolton|3
    Oberyn Martell|3
    Tormund Giantsbane|3|Tormund
    Drogon|3
    Olenna Tyrell|4
    Bronn|4
    Davos Seaworth|4
    Missandei|4
    Grey Worm|4
    Podrick Payne|4
    Lyanna Mormont|4
    Jaqen H'ghar|4
    High Sparrow|4` },
  { id: 'sw', name: 'Star Wars', group: 'Movies', popularity: 0.95,
    about: /Star Wars/i, in: ['Star Wars'], characters: `
    Darth Vader|1|Anakin Skywalker
    Yoda|1
    Luke Skywalker|1
    Princess Leia|1|Leia Organa
    Han Solo|1
    Chewbacca|1
    R2-D2|1
    C-3PO|1
    Obi-Wan Kenobi|2
    Emperor Palpatine|2|Darth Sidious
    Boba Fett|2
    Jabba the Hutt|2|Jabba Desilijic Tiure
    Jar Jar Binks|2
    Darth Maul|2|Maul
    Kylo Ren|2|Ben Solo
    Rey|2|Rey Skywalker
    BB-8|2
    Grogu (Baby Yoda)|2|Grogu
    Padmé Amidala|2
    Lando Calrissian|2|Landonis Balthazar Calrissian
    Mace Windu|3
    Qui-Gon Jinn|3
    Finn|3
    Admiral Ackbar|3|Gial Ackbar
    Count Dooku|3|Dooku
    General Grievous|3|Grievous
    Ahsoka Tano|3
    Wicket the Ewok|3|Wicket Wystri Warrick
    Captain Phasma|4|Phasma
    Grand Moff Tarkin|4|Wilhuff Tarkin
    Watto|4` },
  { id: 'lotr', name: 'The Lord of the Rings', group: 'Movies', editions: { lotrb: 'Books' }, popularity: 0.8,
    about: /Tolkien|Middle-earth|Lord of the Rings|Hobbit/i, in: ['Middle-earth'], characters: `
    Gandalf|1
    Frodo Baggins|1
    Gollum|1
    Legolas|2
    Aragorn|2|Aragorn II Elessar
    Samwise Gamgee|2
    Bilbo Baggins|2
    Gimli|2
    Sauron|2
    Saruman|2
    Pippin|3|Peregrin Took
    Merry|3|Meriadoc Brandybuck
    Boromir|3
    Arwen|3
    Galadriel|3
    Elrond|3
    Treebeard|3
    Éowyn|3
    Smaug|3
    Shelob|4
    Théoden|4
    Faramir|4
    Gríma Wormtongue|4` },
  { id: 'dis', name: 'Disney animated movies', group: 'Movies', popularity: 0.97,
    about: /Disney|Lion King|Aladdin|Little Mermaid|Frozen|Hercules|Moana|Mulan|Tangled|Beauty and the Beast|Jungle Book|Sleeping Beauty|Dalmatians|Peter Pan|Milne|Pinocchio|Hunchback|Lilo/i, in: ['Disney', 'Disney character', 'character', 'The Little Mermaid', 'Aladdin', 'The Lion King', 'Frozen', 'Hercules', 'Beauty and the Beast', 'Mulan', 'Tangled', 'Lilo & Stitch', 'Moana', 'Peter Pan', 'The Jungle Book'], characters: `
    Mickey Mouse|1
    Simba|1
    Elsa|1
    Ariel|1
    Aladdin|1
    Cinderella|1
    Stitch|1
    Winnie the Pooh|1
    The Genie|1|Genie
    Peter Pan|1
    Mulan|1|Fa Mulan
    Olaf|1
    Maleficent|2
    Ursula|2
    Scar|2
    Jafar|2
    Captain Hook|2
    Cruella de Vil|2
    Timon|2
    Moana|2
    Maui|2
    Mushu|2
    Rapunzel|2
    Goofy|1
    Baloo|2
    Hercules|2
    Gaston|2
    Rafiki|3
    Iago|3
    Lumière|3
    Cogsworth|3
    Kronk|3
    Yzma|3
    Hades|2
    Emperor Kuzco|3|Kuzco
    Flounder|3
    Zazu|3
    Meg|3|Megara
    Jiminy Cricket|2
    Quasimodo|3
    Professor Ratigan|4
    Milo Thatch|4|Milo Thatch
    Jim Hawkins|4
    Madame Medusa|4` },
  { id: 'pix', name: 'Pixar movies', group: 'Movies', popularity: 0.93,
    about: /Pixar|Toy Story|Cars|Monsters, Inc|Incredibles|Nemo|Inside Out|Ratatouille|Brave|film Up|Up \(/i, in: ['Toy Story', 'Cars', 'Monsters, Inc.', 'The Incredibles', 'Finding Nemo', 'Inside Out', 'Ratatouille', 'Brave', 'Up', 'Pixar', 'character'], characters: `
    Woody|1
    Buzz Lightyear|1
    Nemo|1
    Lightning McQueen|1
    Dory|1
    Mike Wazowski|1
    WALL-E|1
    Mr. Incredible|1|Bob Parr
    Sulley|2|James P. Sullivan
    Edna Mode|2
    Remy|2
    Jessie|2
    Rex|2
    Mater|2
    Marlin|2
    Frozone|2
    Carl Fredricksen|2
    Russell|2
    Joy|2
    Boo|2
    Syndrome|3
    Lotso|3
    Merida|2
    Randall Boggs|3
    Crush|3
    Roz|3
    Sid Phillips|3
    Dug|3
    Anton Ego|3
    Bing Bong|3
    Hopper|4
    Stinky Pete|4` },
  { id: 'shr', name: 'Shrek', group: 'Movies', popularity: 0.93,
    about: /Shrek|ogre/i, in: ['Shrek', 'character'], characters: `
    Shrek|1
    Donkey|1
    Princess Fiona|1
    Puss in Boots|1
    Lord Farquaad|2
    Gingerbread Man|2|Gingy
    Dragon|2
    Fairy Godmother|3
    Prince Charming|3
    Pinocchio|2
    King Harold|4` },
  { id: 'pir', name: 'Pirates of the Caribbean', group: 'Movies', popularity: 0.8,
    about: /Pirates of the Caribbean/i, in: ['Pirates of the Caribbean'], characters: `
    Jack Sparrow|1
    Will Turner|2
    Elizabeth Swann|2
    Davy Jones|2
    Hector Barbossa|2
    Joshamee Gibbs|4
    Tia Dalma|4
    James Norrington|4` },
  { id: 'hg', name: 'The Hunger Games', group: 'Movies', editions: { hgb: 'Books' }, popularity: 0.72,
    about: /Hunger Games/i, in: ['The Hunger Games'], characters: `
    Katniss Everdeen|1
    Peeta Mellark|2
    Effie Trinket|2
    Haymitch Abernathy|2
    President Snow|2|Coriolanus Snow
    Gale Hawthorne|2
    Rue|3
    Primrose Everdeen|3
    Finnick Odair|3
    Cinna|4
    Caesar Flickerman|4
    Johanna Mason|4` },
  { id: 'dc', name: 'Batman and DC heroes', group: 'Movies', popularity: 0.95,
    about: /DC Comics|DC Universe|Batman|Superman|comic/i, in: ['DC Comics', 'character', 'comics'], characters: `
    Batman|1|Batman (Bruce Wayne)
    Superman|1|Superman (Clark Kent)
    Wonder Woman|1|Wonder Woman (Diana Prince)
    The Joker|1|Joker
    Harley Quinn|1|Harley Quinn (Harleen Quinzel)
    Robin|1|Robin (Dick Grayson)
    Catwoman|1|Catwoman (Selina Kyle)
    The Flash|2|Flash (Barry Allen)
    Aquaman|2|Aquaman (Arthur Curry)
    The Penguin|2|Penguin (Oswald Cobblepot)
    The Riddler|2|Edward Nygma (Prime Earth)
    Lex Luthor|2
    Alfred Pennyworth|2
    Two-Face|2|Two-Face (Harvey Dent)
    Bane|2
    Poison Ivy|2|Pamela Isley (New Earth)
    Green Lantern|2|Green Lantern (Hal Jordan)
    Mr. Freeze|3|Victor Fries (New Earth)
    Commissioner Gordon|3|James Gordon
    Scarecrow|3|Jonathan Crane (New Earth)
    Lois Lane|2
    Ra's al Ghul|4` },

  // ---------------------------------------------------------------- Games
  { id: 'kh', name: 'Kingdom Hearts', group: 'Games', popularity: 0.4,
    about: /Kingdom Hearts|Final Fantasy/i, in: ['Kingdom Hearts'], characters: `
    Sora|2
    Riku|2
    Kairi|2
    Roxas|3
    Axel|3|Lea
    Ansem|3|Ansem, Seeker of Darkness
    Xehanort|3|Master Xehanort
    Xemnas|3
    Aqua|3
    Ventus|3
    Terra|3
    Naminé|3
    Xion|3
    Shadow Heartless|3|Shadow
    Demyx|4
    Larxene|4
    Marluxia|4
    Saïx|4|Isa
    Xigbar|4|Braig
    Vanitas|4
    DiZ|4|Ansem the Wise
    Master Eraqus|4|Eraqus
    Hayner|4
    Moogle|3` },
  { id: 'halo', name: 'Halo', group: 'Games', popularity: 0.6,
    about: /Halo/i, in: ['Halo'], characters: `
    Master Chief|1|John-117
    Cortana|2
    The Arbiter|2|Thel 'Vadam
    Sergeant Johnson|3|Avery Johnson
    Guilty Spark|3|343 Guilty Spark
    Gravemind|3
    Captain Keyes|3|Jacob Keyes
    Miranda Keyes|3
    Dr. Halsey|3|Catherine Elizabeth Halsey
    Noble Six|3|SPARTAN-B312
    Atriox|3
    Escharum|4
    Prophet of Truth|4
    Prophet of Regret|4
    Tartarus|4
    Jorge-052|4
    Kat-B320|4|Catherine-B320
    Emile-A239|4
    Edward Buck|4
    Jameson Locke|4` },
  { id: 'mario', name: 'Super Mario', group: 'Games', popularity: 0.95,
    about: /Mario|Nintendo|Donkey Kong|Yoshi/i, in: ['Mario', 'Nintendo', 'character'], characters: `
    Mario|1
    Luigi|1
    Princess Peach|1
    Bowser|1
    Toad|1
    Yoshi|1
    Donkey Kong|1
    Wario|2
    Waluigi|2
    Princess Daisy|2
    Rosalina|2
    Bowser Jr.|2
    Goomba|2
    Koopa Troopa|2
    Boo|2
    Shy Guy|3
    Birdo|3
    Dry Bones|3
    Lakitu|3
    Diddy Kong|2
    Toadette|3
    King Boo|3
    Kamek|3
    Petey Piranha|4
    Professor E. Gadd|4` },
  { id: 'pkm', name: 'Pokémon', group: 'Games', editions: { pkmtv: 'Television Shows' }, popularity: 0.9,
    about: /Pok[eé]mon/i, in: ['Pokémon'], characters: `
    Pikachu|1
    Charizard|1
    Squirtle|1
    Bulbasaur|1
    Mewtwo|1
    Eevee|1
    Ash Ketchum|1
    Jigglypuff|2
    Snorlax|2
    Meowth|2
    Gengar|2
    Psyduck|2
    Magikarp|2
    Misty|2|Misty (anime)
    Brock|2|Brock (anime)
    Jessie of Team Rocket|2|Jessie
    Mew|2
    Lucario|3
    Ditto|2
    Cubone|3
    Professor Oak|2
    Gyarados|3
    Greninja|3
    Mimikyu|3
    Wobbuffet|3
    Farfetch'd|4
    Bidoof|4` },
  { id: 'zel', name: 'The Legend of Zelda', group: 'Games', popularity: 0.75,
    about: /Zelda/i, in: ['The Legend of Zelda'], characters: `
    Link|1
    Princess Zelda|1
    Ganondorf|2
    Navi|2
    Midna|3
    Epona|3
    Skull Kid|3
    Sheik|3
    Impa|3
    Tingle|3
    Saria|4
    Mipha|4
    Beedle|4
    Fi|4` },

  // ---------------------------------------------------------------- Nickelodeon
  { id: 'sb', name: 'SpongeBob SquarePants', group: 'Television Shows', popularity: 0.95,
    about: /SpongeBob/i, in: ['SpongeBob SquarePants', 'character'], characters: `
    SpongeBob SquarePants|1|SpongeBob SquarePants (character)
    Patrick Star|1
    Squidward Tentacles|1
    Mr. Krabs|1|Eugene H. Krabs
    Plankton|1|Sheldon J. Plankton
    Sandy Cheeks|1
    Gary the Snail|1
    Pearl Krabs|2
    Mrs. Puff|2
    Larry the Lobster|2
    Mermaid Man|2
    Barnacle Boy|2
    Flying Dutchman|2
    Karen Plankton|3
    Patchy the Pirate|3
    Squilliam Fancyson|3
    Bubble Bass|3
    Man Ray|3
    Dirty Bubble|3
    King Neptune|3
    DoodleBob|3
    Old Man Jenkins|4
    Kevin C. Cucumber|4
    Bubble Buddy|4` },
  { id: 'rug', name: 'Rugrats', group: 'Television Shows', popularity: 0.75,
    about: /Rugrats/i, in: ['Rugrats'], characters: `
    Tommy Pickles|1
    Chuckie Finster|1
    Angelica Pickles|1
    Phil DeVille|2
    Lil DeVille|2
    Susie Carmichael|2
    Reptar|2
    Dil Pickles|2
    Grandpa Lou|2|Lou Pickles
    Kimi Finster|3
    Spike|3
    Stu Pickles|3
    Didi Pickles|3
    Cynthia Doll|3|Cynthia
    Chas Finster|4` },
  { id: 'ha', name: 'Hey Arnold!', group: 'Television Shows', popularity: 0.6,
    about: /Hey Arnold/i, in: ['Hey Arnold!'], characters: `
    Arnold|1|Arnold Shortman
    Helga Pataki|2
    Gerald Johanssen|2
    Grandpa Phil|3|Phil Shortman
    Phoebe Heyerdahl|3
    Harold Berman|3
    Stinky Peterson|3
    Stoop Kid|3
    Eugene Horowitz|4
    Rhonda Wellington Lloyd|4
    Big Bob Pataki|4
    Oskar Kokoshka|4` },
  { id: 'fop', name: 'The Fairly OddParents', group: 'Television Shows', popularity: 0.75,
    about: /Fairly Odd/i, in: ['The Fairly OddParents'], characters: `
    Timmy Turner|1
    Cosmo|1
    Wanda|1
    Vicky|2
    Mr. Crocker|2|Denzel Crocker
    Timmy's Dad|2|Mr. Turner
    Jorgen Von Strangle|3
    Crimson Chin|3|The Crimson Chin
    Chester McBadBat|3|Chester McBadbat
    A.J.|3|A.J.
    Trixie Tang|3
    Tootie|3
    Poof|2
    Chip Skylark|4
    Mark Chang|4` },
  { id: 'jn', name: 'Jimmy Neutron', group: 'Television Shows', popularity: 0.7,
    about: /Jimmy Neutron/i, in: ['Jimmy Neutron', 'character'], characters: `
    Jimmy Neutron|1
    Carl Wheezer|2
    Sheen Estevez|2
    Goddard|2
    Cindy Vortex|2
    Hugh Neutron|3
    Libby Folfax|3
    Ms. Fowl|3|Winifred Fowl
    Ultra Lord|3
    Professor Calamitous|4
    Nick Dean|4` },
  { id: 'dp', name: 'Danny Phantom', group: 'Television Shows', popularity: 0.55,
    about: /Danny Phantom/i, in: ['Danny Phantom', 'character'], characters: `
    Danny Phantom|1|Danny Fenton
    Sam Manson|2
    Tucker Foley|2
    Vlad Plasmius|3|Vlad Masters
    Jazz Fenton|3
    Jack Fenton|3
    Ember McLain|3
    Skulker|4
    The Box Ghost|3|Box Ghost
    Dani Phantom|4` },
  { id: 'atla', name: 'Avatar: The Last Airbender', group: 'Television Shows', popularity: 0.72,
    about: /Avatar|Airbender/i, in: ['Avatar: The Last Airbender'], characters: `
    Aang|1
    Katara|2
    Sokka|2
    Zuko|2
    Toph Beifong|2
    Uncle Iroh|2|Iroh
    Appa|2
    Momo|2
    Azula|2
    Fire Lord Ozai|3|Ozai
    Suki|3
    The Cabbage Merchant|3|Cabbage merchant
    Mai|3
    Ty Lee|3
    Admiral Zhao|4|Zhao
    King Bumi|4|Bumi (King of Omashu)
    Jet|4
    Avatar Roku|4|Roku` },
  { id: 'nicktoons', name: 'Other Nicktoons (Rocket Power, Thornberrys, CatDog, Zim)', group: 'Television Shows', popularity: 0.5,
    about: /Nickelodeon|Nicktoon|Thornberrys|Rocket Power|Invader Zim|CatDog|Ren (&|and) Stimpy|Doug|Rocko/i, in: ['Nickelodeon', 'character', 'Invader Zim', 'Doug'], characters: `
    CatDog|1
    Eliza Thornberry|2
    Nigel Thornberry|2
    Donnie Thornberry|3
    Darwin the chimp|3|Darwin Thornberry
    Debbie Thornberry|3
    Otto Rocket|2
    Reggie Rocket|3
    Twister Rodriguez|3
    Squid|4|Sam Dullard
    Invader Zim|2|Zim
    GIR|2
    Dib|3
    Gaz|4
    Ginger Foutley|3
    Norbert Beaver|3
    Daggett Beaver|3
    Ickis|4
    Rocko|2
    Heffer Wolfe|3
    Doug Funnie|2
    Patti Mayonnaise|3
    Ren Höek|2
    Stimpy|2` },
  { id: 'nicklive', name: 'Drake & Josh, Zoey 101 and Ned\'s Declassified', group: 'Television Shows', popularity: 0.6,
    about: /Nickelodeon|Drake (&|and) Josh|Zoey 101|Declassified/i, in: ['Drake & Josh', 'Zoey 101'], characters: `
    Drake Parker|1
    Josh Nichols|1
    Megan Parker|2
    Zoey Brooks|2
    Chase Matthews|3
    Crazy Steve|3
    Helen Dubois|4|Helen DuBois
    Ned Bigby|2
    Moze|3|Jennifer Mosely
    Cookie|3|Simon Nelson-Cook
    Mr. Sweeney|4|Sweeney` },

  // ---------------------------------------------------------------- Disney shows
  { id: 'kp', name: 'Kim Possible', group: 'Television Shows', popularity: 0.72,
    about: /Kim Possible|Disney/i, in: ['Kim Possible', 'character'], characters: `
    Kim Possible|1|Kim Possible (character)
    Ron Stoppable|1
    Rufus|2|Rufus (Kim Possible)
    Shego|2
    Dr. Drakken|2
    Wade Load|2|Wade
    Bonnie Rockwaller|3
    Monkey Fist|3
    Duff Killigan|4
    Señor Senior Sr.|4|Señor Senior, Senior` },
  { id: 'liz', name: 'Lizzie McGuire', group: 'Television Shows', popularity: 0.65,
    about: /Lizzie McGuire|Disney/i, in: ['Lizzie McGuire', 'character'], characters: `
    Lizzie McGuire|1|Lizzie McGuire (character)
    David "Gordo" Gordon|2|David Gordon
    Miranda Sanchez|2
    Matt McGuire|3
    Kate Sanders|3
    Larry Tudgeman|4` },
  { id: 'raven', name: 'That\'s So Raven', group: 'Television Shows', popularity: 0.65,
    about: /That's So Raven|Raven's Home|Disney/i, in: ['That\'s So Raven'], characters: `
    Raven Baxter|1
    Cory Baxter|2
    Chelsea Daniels|2
    Eddie Thomas|2
    Victor Baxter|3
    Tanya Baxter|3
    Stanley|4|Stanley (That's So Raven)` },
  { id: 'even', name: 'Even Stevens', group: 'Television Shows', popularity: 0.45,
    about: /Even Stevens|Disney/i, in: ['Even Stevens'], characters: `
    Louis Stevens|1
    Ren Stevens|2
    Donnie Stevens|3
    Tawny Dean|4` },
  { id: 'suite', name: 'The Suite Life of Zack & Cody', group: 'Television Shows', popularity: 0.68,
    about: /Suite Life|Disney/i, in: ['The Suite Life'], characters: `
    Zack Martin|1
    Cody Martin|1
    London Tipton|2
    Maddie Fitzpatrick|2
    Mr. Moseby|2|Marion Moseby
    Carey Martin|3
    Esteban|3|Esteban Ramirez
    Arwin Hawkhauser|3|Arwin Hochauser
    Muriel|4` },
  { id: 'recess', name: 'Recess', group: 'Television Shows', popularity: 0.55,
    about: /Recess|Disney/i, in: ['Recess'], characters: `
    T.J. Detweiler|2
    Ashley Spinelli|2
    Vince LaSalle|3
    Gretchen Grundler|3
    Mikey Blumberg|3
    Gus Griswald|3
    Miss Finster|3|Muriel Finster
    Principal Prickly|4|Peter Prickly
    Randall Weems|4
    King Bob|4` },
  { id: 'proud', name: 'The Proud Family', group: 'Television Shows', popularity: 0.55,
    about: /Proud Family|Disney/i, in: ['The Proud Family'], characters: `
    Penny Proud|1
    Oscar Proud|2
    Suga Mama|2
    Trudy Proud|3
    Sticky Webb|3
    Dijonay Jones|3
    LaCienega Boulevardez|3
    Zoey Howzer|4
    Puff the Dog|4|Puff` },
  { id: 'phineas', name: 'Phineas and Ferb', group: 'Television Shows', popularity: 0.8,
    about: /Phineas and Ferb|Disney/i, in: ['Phineas and Ferb'], characters: `
    Phineas Flynn|1
    Ferb Fletcher|1
    Perry the Platypus|1
    Dr. Doofenshmirtz|1|Heinz Doofenshmirtz
    Candace Flynn|2
    Isabella Garcia-Shapiro|2
    Buford Van Stomm|2
    Baljeet Tjinder|2
    Jeremy Johnson|3
    Major Monogram|3|Francis Monogram
    Vanessa Doofenshmirtz|3
    Norm|3
    Carl the Intern|4|Carl Karl
    Stacy Hirano|4` },
  { id: 'hannah', name: 'Hannah Montana', group: 'Television Shows', popularity: 0.75,
    about: /Hannah Montana|Disney/i, in: ['Hannah Montana', 'character'], characters: `
    Hannah Montana|1|Miley Stewart
    Lilly Truscott|2
    Oliver Oken|2
    Jackson Stewart|2
    Robby Ray Stewart|2
    Rico Suave|3
    Roxy Roker|4
    Mamaw Ruthie|4|Ruthie Ray Stewart` },
  { id: 'dishow', name: 'Other Disney cartoons (Goof Troop, DuckTales, Gargoyles, Buzz)', group: 'Television Shows', popularity: 0.5,
    about: /Disney|DuckTales|Gargoyles|Toy Story|Lilo|American Dragon|Doug/i, in: ['Disney', 'character', 'Gargoyles', 'DuckTales'], characters: `
    Scrooge McDuck|1
    Max Goof|2
    Launchpad McQuack|2
    Darkwing Duck|2|Darkwing Duck (character)
    Huey Duck|2
    Pete|2
    Webby Vanderquack|3
    Goliath|3|Goliath
    Jake Long|3
    Skeeter Valentine|4
    Pepper Ann|3|Pepper Ann Pearson
    Jumba Jookiba|3
    Pleakley|3
    Emperor Zurg|2|Zurg
    Mira Nova|4` },

  // ---------------------------------------------------------------- Other TV
  { id: 'simp', name: 'The Simpsons', group: 'Television Shows', popularity: 0.93,
    about: /Simpsons/i, in: ['The Simpsons'], characters: `
    Homer Simpson|1
    Bart Simpson|1
    Marge Simpson|1
    Lisa Simpson|1
    Maggie Simpson|1
    Mr. Burns|1|Charles Montgomery Burns
    Ned Flanders|2
    Krusty the Clown|2
    Apu|2|Apu Nahasapeemapetilon
    Moe Szyslak|2
    Milhouse Van Houten|2
    Chief Wiggum|2|Clancy Wiggum
    Ralph Wiggum|2
    Principal Skinner|2|Seymour Skinner
    Barney Gumble|2
    Sideshow Bob|2
    Groundskeeper Willie|3
    Waylon Smithers|2
    Nelson Muntz|2
    Comic Book Guy|3
    Grampa Simpson|2|Abraham Simpson II
    Itchy|3
    Dr. Hibbert|3|Julius Hibbert
    Kent Brockman|4
    Troy McClure|4
    Hans Moleman|4` },
  { id: 'off', name: 'The Office', group: 'Television Shows', popularity: 0.78,
    about: /The Office|Office/i, in: ['The Office'], characters: `
    Michael Scott|1
    Dwight Schrute|1
    Jim Halpert|1
    Pam Beesly|1
    Kevin Malone|2
    Stanley Hudson|2
    Angela Martin|2
    Andy Bernard|2
    Creed Bratton|2
    Toby Flenderson|2
    Kelly Kapoor|2
    Ryan Howard|2
    Oscar Martinez|2
    Phyllis Vance|3
    Meredith Palmer|3
    Darryl Philbin|3
    Erin Hannon|3
    Jan Levinson|3
    Holly Flax|3
    Gabe Lewis|4
    Bob Vance|4
    Mose Schrute|4
    Todd Packer|4` },
  { id: 'fri', name: 'Friends', group: 'Television Shows', popularity: 0.82,
    about: /Friends/i, in: ['Friends'], characters: `
    Rachel Green|1
    Ross Geller|1
    Monica Geller|1
    Chandler Bing|1
    Joey Tribbiani|1
    Phoebe Buffay|1
    Gunther|2
    Janice|2|Janice Hosenstein
    Mike Hannigan|3
    Richard Burke|3
    Marcel the monkey|3|Marcel
    Emily Waltham|4
    Estelle Leonard|4` },
  { id: 'st', name: 'Stranger Things', group: 'Television Shows', popularity: 0.78,
    about: /Stranger Things/i, in: ['Stranger Things'], characters: `
    Eleven|1
    Mike Wheeler|2
    Dustin Henderson|2
    Lucas Sinclair|2
    Will Byers|2
    Steve Harrington|2
    Jim Hopper|2
    Demogorgon|2|The Demogorgon
    Vecna|2|Henry Creel
    Max Mayfield|2
    Joyce Byers|2
    Nancy Wheeler|2
    Eddie Munson|3
    Robin Buckley|3
    Billy Hargrove|3
    Erica Sinclair|3
    Jonathan Byers|3
    Dr. Brenner|4|Martin Brenner
    Murray Bauman|4
    Barb Holland|3|Barbara Holland` },
];

const slug = (s) => s.normalize('NFD').replace(/[^\w\s-]/g, '').trim().toLowerCase().replace(/\s+/g, '-');

export const groups = ['Movies', 'Television Shows', 'Games', 'Books'];

export const titles = TITLES.flatMap(({ characters, editions = {}, ...title }) => [
  title,
  ...Object.entries(editions).map(([id, group]) => ({ ...title, id, group })),
]);
export const titleById = new Map(titles.map((t) => [t.id, t]));

export const characters = TITLES.flatMap((title) =>
  title.characters.trim().split('\n').map((line) => {
    const [name, fame, alias, others] = line.trim().split('|');
    return {
      id: `${title.id}-${slug(name)}`,
      name,
      fame: Number(fame),
      alias: alias || null,
      titleIds: [title.id, ...Object.keys(title.editions ?? {}), ...(others ? others.split(',') : [])],
    };
  }),
);
export const characterById = new Map(characters.map((c) => [c.id, c]));

export const titleLabel = (character) => titleById.get(character.titleIds[0]).name;
