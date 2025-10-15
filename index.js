import express from "express";
import { Server } from "socket.io";
import http from "http";
import router from "./router.js";
import { join } from "path";
import cors from 'cors';
import { addUser, removeUser, getUser, getUserInRoom } from "./user.js";
const PORT = process.env.PORT || 5000;

const app = express();
const server = http.createServer(app);
const io = new Server(server);

io.on("connection", (socket) => {
  console.log("we have  new connection");

  socket.on("Join", ({ name, room }, callback) => {
    // console.log(name, room);
    const { error, user } = addUser({ id: socket.id, name, room });
    if (error) return callback(error);

    socket.emit("meassage", {
      user: "admin",
      text: `${user.room}, welcome to room ${user.room}`,
    });
    socket.broadcast
      .to(user.room)
      .emit("meassage", { user: "admin", text: `${user.name}, has joined!` });
    socket.join(user.room);

    io.to(user.room).emit('roomData', { room: user.room, users: getUserInRoom(user.room) });


    callback();
  });

  socket.on("sendMessage", (message, callback) => {
    const user = getUser(socket.id);
    console.log("room....", user);

    io.to(user.room).emit("meassage", { user: user.name, text: message });

    io.to(user.room).emit("roomData", { room: user.name, users: getUserInRoom(user.room) });

    callback();
  });

  socket.on("disconnect", () => {
    console.log("user had left from back end");
    const user = removeUser(socket.id);

    if (user) {
      io.to(user.room).emit("message", {
        user: "admin",
        text: `${user.name} has Left`,
      });
    }
  });
});

app.use(router);
app.use(cors())

server.listen(PORT, () => {
  console.log(`Server is start at port ${PORT}`);
});
