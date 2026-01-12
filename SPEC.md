# highway car

This is a game that can be played in split screen as well. When starting the game, ask for open single player or two player. Speeds are in kmph.

## Single player

The player should be given choice of cars and colors.

The canvas should render a highway of three lanes. Right side is the fast lane or also lane 1. Cars can go through any of three lanes but trucks can go through only left two lanes.

Trucks go through speeds of 40 to 60. While cars go from speeds 60 to 100. Typical cars will drive only upto speed 80. But on fast lane it is allowed to go upto 100.

The player's car can go for larger speeds upto 200. Player can increase the increase or decrease their speed. Single player can control their car using arrow keys or WASD.

## Two players split screen

Both players play in the same world. The canvas for player 1 renders on the left side with controls WASD. For player 2 it renders on the right side with arrow keys for control.

During the game start both players choose their cars and colors and select ready. Once both are ready then the game starts in a count down.

Initially both players can see each other in their canvas. If some player speeds up then they can go away from the view of the other player. While the other player can catch up with them.

## Cars

There should be 4 cars to choose from:
- Bugati Veyron High Acc, High Top Speed (see from internet).
- Honda Civic Mid Acc, Mid Top Speed,
- Audi R8
- BMW M5

## Interactions

If players dash each other then nothing should happen. But if player dashes some civilian vehicle then both players restart from a rolling speed of 80 on the mid and fast lane.

## Civilian vehicles

These vehicles can be on varying speeds according to the lanes and type of vehicle.
- Truck 40 to 60 only on left or mid lane.
- Bus 60 to 80 on left or mid lane.
- Bus Shivnery 80 to 100 on any lane. We can slighlty color this bus differently.
- SUV car 80 to 100 on any lane
- Hachback 60 to 80 on any lane
- Sedan 60 to 100 on any lane

The cars may change the lane if there is someone slower in front of them. They should be able to give indicators half of the time.
